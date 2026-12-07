.DEFAULT_GOAL := help

TEST_FILE ?=
SEED_START ?= 1
SEED_END ?= $(SEED_START)
STRATEGIES ?=

export TEST_FILE SEED_START SEED_END STRATEGIES

.PHONY: help install dev typecheck build test install-chromium test-e2e start-api compare-ai

help:
	@printf '%s\n' \
		'make install          Install dependencies from the lockfile' \
		'make dev              Start the web app and API' \
		'make typecheck        Check TypeScript types' \
		'make build            Build all workspaces' \
		'make test             Run unit tests (optional TEST_FILE)' \
		'make install-chromium Install Chromium for Playwright' \
		'make test-e2e         Run browser tests (optional TEST_FILE)' \
		'make start-api        Start the built API' \
		'make compare-ai       Compare AI strategies (SEED_START, SEED_END, STRATEGIES)'

install:
	npm ci

dev:
	npm run dev

typecheck:
	npm run typecheck

build:
	npm run build

test:
	npm test -- $${TEST_FILE:+"$$TEST_FILE"}

install-chromium:
	npx playwright install chromium

test-e2e:
	npm run test:e2e -- $${TEST_FILE:+"$$TEST_FILE"}

start-api:
	npm run start -w @game/api

compare-ai:
	npm run build -w @game/core
	set -f && node packages/game-core/scripts/compare-ai.mjs "$$SEED_START" "$$SEED_END" $$STRATEGIES
