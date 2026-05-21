.PHONY: up up-infra down build status logs run-test clear-db

# Start all services in the background and build their Docker images
up:
	docker compose up -d --build

# Start only infrastructure services (Zookeeper, Kafka, Redis, PostgreSQL)
up-infra:
	docker compose up -d zookeeper kafka redis postgres

# Stop all services and remove containers, networks, and volumes
down:
	docker compose down -v

# Rebuild and restart specific containers
build:
	docker compose build

# Show the status of running containers
status:
	docker compose ps

# View real-time logs from all containers
logs:
	docker compose logs -f

# Run the k6 load test script
run-test:
	@echo "Starting k6 load test..."
	k6 run k6-script.js

# Clear PostgreSQL data and Flush Redis cache for a fresh test run
clear-db:
	@echo "Clearing PostgreSQL database table..."
	docker exec -t poc-postgres psql -U postgres -d poc_noti -c "TRUNCATE TABLE \"Notifications\" RESTART IDENTITY CASCADE;" || echo "Postgres truncate failed (Table may not exist yet)."
	@echo "Flushing Redis cache..."
	docker exec -t poc-redis redis-cli FLUSHALL
	@echo "Done! The system is now ready for a fresh test run."
