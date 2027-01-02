#!/usr/bin/env bash
# Stops early where Docker lacks a plugin. Without buildx, Docker falls back to a builder that ignores Dockerfile.dockerignore.
for plugin in compose buildx; do
  docker "$plugin" version >/dev/null 2>&1 || { echo "FAIL  Docker's $plugin plugin is missing on this machine" >&2; exit 1; }
done
