# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.7] - 2026-12-23

- Fix `AsyncQueue.close()` leaving a `for await` loop waiting forever when the queue was already empty.
- `AsyncQueue.dequeue()` rejects with the new `QueueClosedError` when the queue is closed and empty. It used to wait forever.
- Fix an unhandled rejection when a `dequeue()` with a signal is aborted.
- Fix `require("@j4mesim/asynced")`, which failed with "Cannot find module './mutex/index.js'".

## [0.1.6] - 2025-06-07

- Fix AsyncQueue iterator's unbounded production with maxsize for backpressure.
- Add readme.

## [0.1.5] - 2025-01-15

- Add closed property to AsyncQueue

## [0.1.4] - 2025-01-15

- Fix AsyncQueue iterator.

## [0.1.3] - 2025-01-15

- Update AsyncQueue to support AbortSignal API

## [Unreleased]

## [0.0.0] - 2025-08-19

- Use module: nodenext instead of bundler

## [0.0.0] - 2025-07-12

### Added

- Initial project setup.
- `AsyncQueue` for managing sequential asynchronous tasks.
- `Mutex` for resource locking.
- `asynced/simple` for utility functions.
- `asynced/effect` for safe callback handling
