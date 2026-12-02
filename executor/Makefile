SHELL := /bin/bash
.DEFAULT_GOAL := help

# Config — override on the command line when needed, e.g. make psql DB_NAME=other-db
DB_NAME ?= ek-print-website-db
DB_USER ?= postgres
# Restricted CRUD-only role user-backend connects with in prod — keep in sync with executor/.env
APP_DB_USERNAME ?= ek_print_app
COMPOSE  = docker compose

# NOTE: recipes must be indented with real tabs, not spaces.

# HELP
# This will output the help for each task
.PHONY: help
help: ## Show this help
	@awk 'BEGIN {FS = ":.*?## "} /^[a-zA-Z_-]+:.*?## / {printf "\033[36m%-26s\033[0m %s\n", $$1, $$2}' $(MAKEFILE_LIST)

# ============================================================
# DOCKER TASKS
# ============================================================

.PHONY: check-docker
check-docker: ## Verify docker + compose plugin are installed
	@command -v docker >/dev/null 2>&1 || { echo "ERROR: docker is not installed. Install Docker Desktop or docker-ce with the compose plugin."; exit 1; }
	@$(COMPOSE) version >/dev/null 2>&1 || { echo "ERROR: 'docker compose' plugin not found."; exit 1; }

.PHONY: up
up: check-docker ## Build images (if needed) and start the whole stack
	@$(COMPOSE) up -d --build --wait postgres redis
	@$(COMPOSE) run --rm admin-backend npm run db:migrate
	@$(COMPOSE) up -d --build --wait
	@$(MAKE) --no-print-directory ps

.PHONY: dirty-up
dirty-up: check-docker ## Start the stack WITHOUT rebuilding images
	@$(COMPOSE) up -d --wait postgres redis
	@$(COMPOSE) run --rm admin-backend npm run db:migrate
	@$(COMPOSE) up -d --wait
	@$(MAKE) --no-print-directory ps

.PHONY: down
down: ## Stop and remove containers (data/volumes are kept)
	@$(COMPOSE) down --remove-orphans

.PHONY: restart
restart: down up ## Restart the whole stack (rebuild)

.PHONY: build
build: check-docker ## (Re)build all service images
	@echo "Building docker images — grab a coffee and wait."
	@$(COMPOSE) build --force-rm
	@echo "Docker images built"

.PHONY: ps
ps: ## Show container status
	@$(COMPOSE) ps

.PHONY: logs
logs: ## Tail service logs (all, or one: make logs s=user-backend)
	@$(COMPOSE) logs -f $(s)

.PHONY: wipe
wipe: ## Stop the stack AND delete its volumes (destroys all database data)
	@$(COMPOSE) down -v --remove-orphans

.PHONY: wipe-all
wipe-all: ## Stop the stack, delete volumes AND locally built images (full clean, scoped to this project)
	@$(COMPOSE) down -v --remove-orphans --rmi local

# ============================================================
# DATABASE TASKS
# admin-backend OWNS the schema: all migrations + seeders live there and run
# in the admin-backend container. user-backend only holds the Sequelize
# models matching that schema. Both share one database and one
# sequelize_migration_meta table, so migrations run exactly once.
# ============================================================

.PHONY: ensure-db
ensure-db: check-docker ## Create DB_NAME in postgres if missing (the volume may predate the DB rename)
	@$(COMPOSE) up -d --wait postgres
	@if $(COMPOSE) exec -T postgres psql -U $(DB_USER) -tAc "SELECT 1 FROM pg_database WHERE datname='$(DB_NAME)'" | grep -q 1; then \
		echo "Database '$(DB_NAME)' already exists"; \
	else \
		echo "Creating database '$(DB_NAME)'"; \
		$(COMPOSE) exec -T postgres psql -U $(DB_USER) -c 'CREATE DATABASE "$(DB_NAME)"'; \
	fi

.PHONY: migrate
migrate: migrate-admin ## Run pending migrations (admin-backend owns the schema)

.PHONY: migrate-admin
migrate-admin: check-docker ## Run pending admin-backend migrations (schema owner)
	@$(COMPOSE) run --rm admin-backend npm run db:migrate

.PHONY: migrate-status
migrate-status: check-docker ## Show migration status (admin-backend)
	@$(COMPOSE) run --rm admin-backend npm run db:migrate:status

.PHONY: migrate-undo
migrate-undo: check-docker ## Undo the LAST migration (runs in admin-backend, the schema owner)
	@$(COMPOSE) run --rm admin-backend npm run db:migrate:undo

.PHONY: seed
seed: seed-admin ## Run all seeders (admin-backend owns them)

.PHONY: seed-admin
seed-admin: check-docker ## Run admin-backend seeders (super admin login comes from the admin-backend seed (env: ADMIN_SEED_EMAIL))
	@$(COMPOSE) run --rm admin-backend npm run db:seed

.PHONY: setup-db
setup-db: ensure-db migrate seed ## Ensure database exists, migrate + seed (via admin-backend)

.PHONY: reset-db
reset-db: check-docker ## DROP and recreate the database, then migrate + seed (DESTROYS all order data!)
	@$(COMPOSE) up -d --wait postgres
	@$(COMPOSE) exec -T postgres psql -U $(DB_USER) -c 'DROP DATABASE IF EXISTS "$(DB_NAME)" WITH (FORCE);'
	@$(COMPOSE) exec -T postgres psql -U $(DB_USER) -c 'CREATE DATABASE "$(DB_NAME)";'
	@$(MAKE) --no-print-directory setup-db

.PHONY: psql
psql: ## Open a psql console on the app database
	@$(COMPOSE) exec postgres psql -U $(DB_USER) -d $(DB_NAME)

.PHONY: redis-cli
redis-cli: ## Open a redis-cli console
	@$(COMPOSE) exec redis redis-cli

.PHONY: migration-create
migration-create: ## Create an empty migration file in admin-backend: make migration-create name=create-thing
	@test -n "$(name)" || { echo 'Usage: make migration-create name=create-thing'; exit 1; }
	@cd ../admin-backend && npm run db:migration:create -- $(name)

# ============================================================
# FRONTENDS (run on the host — their compose services are commented out)
# ============================================================

.PHONY: install-frontends
install-frontends: ## npm install for both frontends
	@cd ../user-frontend && npm install
	@cd ../admin-frontend && npm install

.PHONY: dev-user-frontend
dev-user-frontend: ## Run user-frontend dev server (http://localhost:3000)
	@cd ../user-frontend && npm run dev

.PHONY: dev-admin-frontend
dev-admin-frontend: ## Run admin-frontend dev server
	@cd ../admin-frontend && npm run dev

# ============================================================
# PRODUCTION TASKS (docker-compose.production.yml)
# Stack: postgres + redis + user-backend + admin-backend + worker ONLY.
# The frontends ship to Vercel — no frontend or proxy services here.
# Container names, volumes, network and the compose project are pinned
# to ek-print-* by the compose file itself.
# Dev and prod share the ek-print project name and data volumes —
# never run both stacks on the same machine at the same time.
# Requires executor/.env (cp .env.production .env) with real secrets.
# No prod-seed / prod-wipe targets on purpose: never seed production
# and never drop production data from a make shortcut.
# ============================================================

PROD = $(COMPOSE) -f docker-compose.production.yml --env-file .env

.PHONY: prod-env-check
prod-env-check: check-docker ## (internal) Fail unless executor/.env and backend .env.production files have real secrets
	@test -f .env || { echo "executor/.env not found — run: cp .env.production .env  then fill in real secrets"; exit 1; }
	@if grep -q 'change-me' .env; then echo "ERROR: executor/.env still has 'change-me' placeholder values"; exit 1; fi
	@for f in ../admin-backend/.env.production ../user-backend/.env.production; do \
		test -f $$f || { echo "ERROR: $$f not found"; exit 1; }; \
		if grep -q 'your_super_secret' $$f; then echo "ERROR: $$f still has placeholder JWT secrets — set real JWT_LOGIN_SECRET / JWT_REFRESH_SECRET"; exit 1; fi; \
	done
	@if grep -q 'your-frontend.vercel.app' ../user-backend/.env.production; then echo "WARN: user-backend ALLOWED_ORIGIN is still the example Vercel URL — set the real frontend domain(s)"; fi
	@if grep -q 'your-admin-frontend.vercel.app' ../admin-backend/.env.production; then echo "WARN: admin-backend ALLOWED_ORIGIN is still the example Vercel URL — set the real admin domain(s)"; fi

.PHONY: prod-up
prod-up: prod-env-check ## Build + start prod: db, migrations, DB role, then backends + worker
	@$(PROD) up -d --build --wait postgres redis
	@$(PROD) run --rm --build admin-backend npm run db:migrate
	@$(MAKE) --no-print-directory prod-db-role
	@$(PROD) up -d --build --wait
	@$(MAKE) --no-print-directory prod-ps

.PHONY: prod-down
prod-down: ## Stop the production stack (data volumes are kept)
	@$(PROD) down --remove-orphans

.PHONY: prod-restart
prod-restart: prod-down prod-up ## Rebuild + restart the production stack

.PHONY: prod-build
prod-build: prod-env-check ## Build all production images without starting them
	@$(PROD) build

.PHONY: prod-db-role
prod-db-role: prod-env-check ## Ensure the restricted user-backend DB role exists (CRUD-only grants, idempotent)
	@$(PROD) up -d --wait postgres
	@if $(PROD) exec -T postgres psql -U $(DB_USER) -tAc "SELECT 1 FROM pg_roles WHERE rolname='$(APP_DB_USERNAME)'" | grep -q 1; then \
		echo "DB role '$(APP_DB_USERNAME)' already exists"; \
	else \
		echo "Creating restricted DB role '$(APP_DB_USERNAME)'"; \
		$(PROD) exec -T postgres psql -U $(DB_USER) -c 'CREATE ROLE "$(APP_DB_USERNAME)" LOGIN'; \
	fi
	@pw=$$(sed -n 's/^APP_DB_PASSWORD=//p' .env | tr -d '\r'); \
	test -n "$$pw" || { echo "ERROR: APP_DB_PASSWORD missing in executor/.env"; exit 1; }; \
	esc=$$(printf '%s' "$$pw" | sed "s/'/''/g"); \
	printf 'ALTER ROLE "$(APP_DB_USERNAME)" PASSWORD %s;\n' "'$$esc'" \
		| $(PROD) exec -T postgres psql -U $(DB_USER) -d $(DB_NAME) -v ON_ERROR_STOP=1 > /dev/null
	@printf '%s\n' \
		'GRANT CONNECT ON DATABASE "$(DB_NAME)" TO "$(APP_DB_USERNAME)";' \
		'GRANT USAGE ON SCHEMA public TO "$(APP_DB_USERNAME)";' \
		'GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO "$(APP_DB_USERNAME)";' \
		'GRANT USAGE, SELECT, UPDATE ON ALL SEQUENCES IN SCHEMA public TO "$(APP_DB_USERNAME)";' \
		'GRANT USAGE ON ALL TYPES IN SCHEMA public TO "$(APP_DB_USERNAME)";' \
		'ALTER DEFAULT PRIVILEGES FOR ROLE $(DB_USER) IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO "$(APP_DB_USERNAME)";' \
		'ALTER DEFAULT PRIVILEGES FOR ROLE $(DB_USER) IN SCHEMA public GRANT USAGE, SELECT, UPDATE ON SEQUENCES TO "$(APP_DB_USERNAME)";' \
		'ALTER DEFAULT PRIVILEGES FOR ROLE $(DB_USER) IN SCHEMA public GRANT USAGE ON TYPES TO "$(APP_DB_USERNAME)";' \
		| $(PROD) exec -T postgres psql -U $(DB_USER) -d $(DB_NAME) -v ON_ERROR_STOP=1 > /dev/null
	@echo "DB role '$(APP_DB_USERNAME)' ready (CRUD only — no schema changes)"

.PHONY: prod-migrate
prod-migrate: prod-env-check ## Run pending prod migrations (admin-backend owns the schema)
	@$(PROD) run --rm --build admin-backend npm run db:migrate

.PHONY: prod-migrate-status
prod-migrate-status: prod-env-check ## Show prod migration status
	@$(PROD) run --rm --build admin-backend npm run db:migrate:status

.PHONY: prod-ps
prod-ps: ## Show production container status
	@$(PROD) ps

.PHONY: prod-logs
prod-logs: ## Tail production logs (all, or one: make prod-logs s=user-backend)
	@$(PROD) logs -f $(s)

.PHONY: prod-psql
prod-psql: ## Open a psql console on the prod database
	@$(PROD) exec postgres psql -U $(DB_USER) -d $(DB_NAME)

.PHONY: prod-redis-cli
prod-redis-cli: ## Open a redis-cli console on prod redis
	@$(PROD) exec redis redis-cli

# ============================================================
# ONE-SHOT TASKS
# ============================================================

.PHONY: setup
setup: check-docker build up setup-db install-frontends ## Fresh project setup: build, start, create DB, migrate, seed, install frontend deps

.PHONY: reset
reset: wipe-all setup ## Full reset: wipe volumes + images, then setup from scratch
