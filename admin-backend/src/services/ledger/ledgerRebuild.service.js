// src/services/ledger/ledgerRebuild.service.js
// Full rebuild of the cash_transactions ledger from source-of-truth data.
// Runs nightly (BullMQ cron) and can be triggered manually — it makes the
// ledger self-healing: manual SQL fixes, missed entries or drift are
// corrected automatically from what the tables + audit logs actually say.
//
// Sources (same algorithm as the one-time backfill migration):
//   1. audit_logs (entity='order', create|update) — the amount_received
//      timeline per order: create row = advance, each update delta = a
//      payment (in) or correction-down (reversal, out), dated by the audit
//      row's created_at (business day = IST date of that instant).
//   2. orders with no audit trail — one entry for the current
//      amount_received at the order's created_at.
//   3. expenses — one 'out' row per expense on its expense_date.
//   4. old_payments — one 'in' row per old payment on its payment_date.
//   5. existing manual_adjustment rows are PRESERVED (they have no source
//      table — opening balance trues etc.) and re-inserted at their
//      original instants.
//
// Everything runs in one SQL transaction: delete all rows, regenerate,
// commit — a reader either sees the old or the new complete chain.
import { randomUUID } from 'crypto';
import db from '@src/db/models/index.js';
import { Logger } from '@src/utils/logger.js';

const IST_DATE = (instant) =>
  new Date(instant).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

export const rebuildCashLedger = async () => {
  const sequelize = db.sequelize;

  return sequelize.transaction(async (t) => {
    const options = { transaction: t };

    // --- 1. order amount_received timeline from audit logs ---
    const [orderLogs] = await sequelize.query(
      `SELECT entity_id, action, before, after, created_at, actor_id
       FROM audit_logs
       WHERE entity = 'order' AND action IN ('create', 'update')
         AND entity_id IS NOT NULL
       ORDER BY created_at ASC`,
      options
    );

    const orderTimelines = new Map();
    for (const log of orderLogs) {
      const afterAmount = Number(log.after?.amount_received ?? 0);
      const beforeAmount = Number(log.before?.amount_received ?? 0);
      let timeline = orderTimelines.get(log.entity_id);
      if (!timeline) {
        timeline = {
          // First log for the order: an update's "before" money also arrived
          // pre-log — count it at the same instant as the starting amount.
          initialAmount: log.action === 'update' ? beforeAmount : 0,
          initialAt: log.created_at,
          initialActor: log.actor_id ?? null,
          deltas: []
        };
        orderTimelines.set(log.entity_id, timeline);
      }
      const delta = afterAmount - beforeAmount;
      if (Math.abs(delta) > 0.0001) {
        timeline.deltas.push({ delta, at: log.created_at, actor: log.actor_id ?? null });
      }
    }

    const events = [];

    const coveredOrderIds = new Set(orderTimelines.keys());
    for (const [orderId, timeline] of orderTimelines) {
      if (timeline.initialAmount > 0) {
        events.push({
          at: timeline.initialAt, type: 'order_payment', direction: 'in',
          amount: timeline.initialAmount, refType: 'order', refId: orderId,
          actor: timeline.initialActor, businessDate: null
        });
      }
      for (const { delta, at, actor } of timeline.deltas) {
        events.push({
          at,
          type: delta > 0 ? 'order_payment' : 'order_payment_reversal',
          direction: delta > 0 ? 'in' : 'out',
          amount: Math.abs(delta),
          refType: 'order', refId: orderId, actor: actor ?? null,
          businessDate: null
        });
      }
    }

    // --- 2. orders with no audit trail (fallback: current amount, once) ---
    const [orphanOrders] = await sequelize.query(
      `SELECT o.id, o.amount_received, o.created_at
       FROM orders o
       WHERE o.amount_received > 0
         AND NOT EXISTS (
           SELECT 1 FROM audit_logs a
           WHERE a.entity = 'order' AND a.entity_id = o.id::text
             AND a.action IN ('create', 'update')
         )`,
      options
    );
    for (const order of orphanOrders) {
      events.push({
        at: order.created_at, type: 'order_payment', direction: 'in',
        amount: Number(order.amount_received), refType: 'order',
        refId: order.id, actor: null, businessDate: null
      });
    }

    // --- 3. expenses ---
    const [expenses] = await sequelize.query(
      'SELECT id, expense_date, amount, created_at, created_by FROM expenses',
      options
    );
    for (const expense of expenses) {
      events.push({
        at: expense.created_at, type: 'expense', direction: 'out',
        amount: Number(expense.amount), refType: 'expense', refId: expense.id,
        actor: expense.created_by ?? null, businessDate: expense.expense_date
      });
    }

    // --- 4. old payments ---
    const [oldPayments] = await sequelize.query(
      'SELECT id, payment_date, amount, created_at, created_by FROM old_payments',
      options
    );
    for (const payment of oldPayments) {
      events.push({
        at: payment.created_at, type: 'old_payment', direction: 'in',
        amount: Number(payment.amount), refType: 'old_payment',
        refId: payment.id, actor: payment.created_by ?? null,
        businessDate: payment.payment_date
      });
    }

    // --- 5. preserve existing manual adjustments at their original instants ---
    const [adjustments] = await sequelize.query(
      `SELECT transaction_date, direction, amount, note, created_by, created_at
       FROM cash_transactions WHERE type = 'manual_adjustment'
       ORDER BY created_at ASC`,
      options
    );
    for (const adj of adjustments) {
      events.push({
        at: adj.created_at, type: 'manual_adjustment', direction: adj.direction,
        amount: Number(adj.amount), refType: null, refId: null,
        actor: adj.created_by ?? null, businessDate: adj.transaction_date,
        note: adj.note
      });
    }

    // --- order by actual recorded instant, assign running balance from 0 ---
    events.sort((a, b) => new Date(a.at) - new Date(b.at));

    let balance = 0;
    const rows = events.map((event) => {
      const amount = Math.round(event.amount * 100) / 100;
      const balanceBefore = Math.round(balance * 100) / 100;
      balance = Math.round(
        (balanceBefore + (event.direction === 'in' ? amount : -amount)) * 100
      ) / 100;
      return {
        id: randomUUID(),
        transaction_date: event.businessDate ?? IST_DATE(event.at),
        type: event.type,
        direction: event.direction,
        amount,
        balance_before: balanceBefore,
        balance_after: balance,
        ref_type: event.refType,
        ref_id: event.refId,
        note: event.note ?? null,
        created_by: event.actor,
        created_at: event.at,
        updated_at: new Date()
      };
    });

    // --- swap: delete everything, insert the regenerated chain ---
    await sequelize.query('DELETE FROM cash_transactions', options);
    if (rows.length > 0) {
      const CHUNK = 500;
      for (let i = 0; i < rows.length; i += CHUNK) {
        await db.sequelize.getQueryInterface().bulkInsert(
          'cash_transactions', rows.slice(i, i + CHUNK), options
        );
      }
    }

    Logger.info('Cash ledger rebuild complete', {
      entries: rows.length,
      ordersFromAudit: coveredOrderIds.size,
      ordersFallback: orphanOrders.length,
      expenses: expenses.length,
      oldPayments: oldPayments.length,
      adjustmentsPreserved: adjustments.length,
      balanceInHand: balance
    });

    return {
      entries: rows.length,
      ordersFromAudit: coveredOrderIds.size,
      ordersFallback: orphanOrders.length,
      expenses: expenses.length,
      oldPayments: oldPayments.length,
      adjustmentsPreserved: adjustments.length,
      balance_in_hand: balance
    };
  });
};
