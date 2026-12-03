import { sendResponse } from '@src/helpers/response.helpers.js';
import { AdminListHandler, AdminGetHandler, AdminCreateHandler, AdminUpdateHandler, AdminDeleteHandler, AdminBulkProductImportHandler } from '@src/services/adminCommerce.handler.js';

const resources = {
  categories: 'Category', products: 'Product', customers: 'Customer', orders: 'Order', 'abandoned-carts': 'AbandonedCart',
  banners: 'Banner', 'content-pages': 'ContentPage', enquiries: 'Enquiry', 'notification-templates': 'NotificationTemplate'
};

const parseCsv = (text) => {
  const rows=[]; let row=[]; let field=''; let quoted=false;
  for(let i=0;i<text.length;i++){ const c=text[i]; if(c==='"'){ if(quoted && text[i+1]==='"'){field+='"';i++;} else quoted=!quoted; } else if(c===','&&!quoted){row.push(field);field='';} else if((c==='\n'||c==='\r')&&!quoted){ if(c==='\r'&&text[i+1]==='\n')i++; row.push(field); if(row.some(v=>v.trim()))rows.push(row); row=[];field=''; } else field+=c; }
  if(field||row.length){row.push(field);if(row.some(v=>v.trim()))rows.push(row);}
  if(!rows.length)return [];
  const headers=rows.shift().map(v=>v.trim().toLowerCase());
  return rows.map(values=>Object.fromEntries(headers.map((h,i)=>[h,(values[i]||'').trim()])));
};

class AdminCommerceController {
  static list(resource) { return async (req,res,next) => { const result=await AdminListHandler.execute({resource,modelName:resources[resource],...req.query},req.context); sendResponse({req,res,next},result,`${resource} retrieved successfully`); }; }
  static get(resource) { return async (req,res,next) => { const result=await AdminGetHandler.execute({resource,modelName:resources[resource],id:req.params.id},req.context); sendResponse({req,res,next},result,`${resource} retrieved successfully`); }; }
  static create(resource) { return async (req,res,next) => { const result=await AdminCreateHandler.execute({resource,modelName:resources[resource],...req.body},req.context); sendResponse({req,res,next},result,`${resource} created successfully`); }; }
  static update(resource) { return async (req,res,next) => { const result=await AdminUpdateHandler.execute({resource,modelName:resources[resource],id:req.params.id,...req.body},req.context); sendResponse({req,res,next},result,`${resource} updated successfully`); }; }
  static remove(resource) { return async (req,res,next) => { const result=await AdminDeleteHandler.execute({resource,modelName:resources[resource],id:req.params.id},req.context); sendResponse({req,res,next},result,`${resource} deleted successfully`); }; }
  static async bulkProducts(req,res,next) {
    const text=req.file?.buffer?.toString('utf8')||'';
    const rows=parseCsv(text);
    const result=await AdminBulkProductImportHandler.execute({rows},req.context);
    sendResponse({req,res,next},result,'Bulk product import completed');
  }
}

export default AdminCommerceController;
