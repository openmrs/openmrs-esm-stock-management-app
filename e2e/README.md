# E2E Tests

This directory contains an E2E test suite using the [Playwright](https://playwright.dev)
framework.

## Getting Started

Please ensure that you have followed the basic installation guide in the [root README](../README.md). First, create your local `.env` file from `example.env`:

```sh
cp example.env .env
```

Once everything is set up, make sure the dev server is running by using:

```sh
yarn start
```

Then, in a separate terminal, run:

```sh
yarn test-e2e --headed
```

`example.env` sets `E2E_BASE_URL` to `http://localhost:8080/openmrs`. You can override it by editing `.env` or exporting `E2E_BASE_URL` beforehand:

```sh
# Example: point the tests at another server
export E2E_BASE_URL=https://dev3.openmrs.org/openmrs

# Run all e2e tests:
yarn test-e2e --headed
```

To run a specific test by title:

```sh
yarn test-e2e --headed -g "title of the test"
```

Check [this documentation](https://playwright.dev/docs/running-tests#command-line) for more running options.  

It is also highly recommended to install the companion VS Code extension:
https://playwright.dev/docs/getting-started-vscode

## Writing New Tests

In general, it is recommended to read through the official [Playwright docs](https://playwright.dev/docs/intro)
before writing new test cases. The project uses the official Playwright test runner and,
generally, follows a very simple project structure:

```
e2e
|__ core
|   ^ Contains code related to the test runner itself, e.g. global setup and custom test fixtures.
|     You probably need to touch this infrequently.
|__ fixtures
|   ^ Contains fixtures (https://playwright.dev/docs/test-fixtures) which are used
|     to run reusable setup/teardown tasks.
|__ pages
|   ^ Contains page object model classes for interacting with the frontend.
|     See https://playwright.dev/docs/test-pom for details.
|__ specs
|   ^ Contains the actual test cases/specs. New tests should be placed in this folder.
|__ support
    ^ Contains support files required to run e2e tests, e.g. Docker Compose files.
```

When you want to write a new test case, start by creating a new spec in `./specs`.
Depending on what you want to achieve, you might want to create new fixtures and/or
page object models. To see examples, have a look at the existing code to see how these
different concepts play together.

## Open reports from GitHub Actions

To download the report from a GitHub Actions run, follow these steps:

1. Go to the artifacts section of the workflow run and locate `playwright-report`.
2. Download the report archive and unzip it using a tool of your choice.
3. Open `index.html` in a web browser to view the report.

The report shows a full summary of your tests, including which tests passed, failed, were skipped, or were flaky, along with error details, steps, and failure video recordings. Simply click on a test to view its details.

## Debugging Tests

Refer to [this documentation](https://playwright.dev/docs/debug) on how to debug a test.

## Configuration

`playwright.config.ts` loads environment variables from a local `.env` file (created via `cp example.env .env`):

- `E2E_BASE_URL` — Base OpenMRS URL (e.g., `http://localhost:8080/openmrs`)
- `E2E_USER_ADMIN_USERNAME` / `E2E_USER_ADMIN_PASSWORD` — Credentials used during global setup
- `E2E_LOGIN_DEFAULT_LOCATION_UUID` — Default login location UUID

## GitHub Actions integration

The `.github/workflows/e2e.yml` workflow runs on pull requests and pushes to `main` via a single `run_e2e_tests` job:

1. Copies `example.env` to `.env`, installs dependencies, and builds the app.
2. Starts an isolated Docker environment using `e2e/support/github/run-e2e-docker-env.sh` and waits for OpenMRS to respond on `http://localhost:8080/openmrs/login.htm`.
3. Runs `yarn test-e2e` on Chromium (`Desktop Chrome`).
4. Uploads the `playwright-report` and `server-logs` artifacts.

## Troubleshooting tips

On MacOS, you might run into the following error:
```browserType.launch: Executable doesn't exist at /Users/<user>/Library/Caches/ms-playwright/chromium-1015/chrome-mac/Chromium.app/Contents/MacOS/Chromium```
In order to fix this, you can attempt to force the browser reinstallation by running:
```PLAYWRIGHT_BROWSERS_PATH=/Users/$USER/Library/Caches/ms-playwright npx playwright install```
