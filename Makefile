.DEFAULT_GOAL := help
.PHONY: help install check lint typecheck test validate fmt run build preview zip android solve smoke

help:
	@echo "Targets:"
	@echo "  install    Install npm dependencies (npm ci)"
	@echo "  check      Quality gate: lint + typecheck + test + validate (run before every commit)"
	@echo "  fmt        Apply Prettier"
	@echo "  run        Start the Vite dev server (npm run dev)"
	@echo "  build      Production web build into dist/"
	@echo "  preview    Serve the production build"
	@echo "  zip        Build and zip dist/ for an itch.io HTML5 upload (loop-web.zip)"
	@echo "  android    Build the web app and sync it into android/ (open in Android Studio to build)"
	@echo "  solve      Solve a room: make solve R=src/levels/room-001.json"
	@echo "  smoke      Run a smoke script: make smoke S=tmp/smoke_tests/1-foo-smoke.sh"

install:
	npm ci

lint:
	npx eslint . && npx prettier --check .

typecheck:
	npx tsc --noEmit

test:
	npx vitest run

validate:
	npx tsx src/tools/validate.ts

# Run the gates in parallel; fail if any fails.
check:
	@$(MAKE) -s lint & P1=$$!; $(MAKE) -s typecheck & P2=$$!; $(MAKE) -s test & P3=$$!; $(MAKE) -s validate & P4=$$!; \
	wait $$P1; R1=$$?; wait $$P2; R2=$$?; wait $$P3; R3=$$?; wait $$P4; R4=$$?; exit $$((R1 | R2 | R3 | R4))

fmt:
	npx prettier --write .

run:
	npm run dev

build:
	npm run build

preview:
	npm run preview

zip: build
	rm -f loop-web.zip && cd dist && zip -qr ../loop-web.zip . && cd .. && ls -lh loop-web.zip

android: build
	npx cap sync android
	@echo "Next: npx cap open android  (needs Android Studio + JDK 21)"

solve:
	@test -n "$(R)" || { echo "usage: make solve R=src/levels/<file>.json"; exit 2; }
	npx tsx src/tools/solve.ts "$(R)"

# Smoke tests are NOT unit tests: they start the real dev server / real build and hit it over HTTP.
smoke:
	@test -n "$(S)" || { echo "usage: make smoke S=tmp/smoke_tests/<n>-<slug>-smoke.sh"; exit 2; }
	@bash $(HOME)/.claude/skills/repo-starter/scripts/check_smoke.sh "$(S)"
	@bash "$(S)"
