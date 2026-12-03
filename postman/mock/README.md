# Mocking BankSim

Mocks let a frontend, a test suite or another team work against **planned** BankSim endpoints before they exist.

## Sources a mock can be built from

1. **Saved examples in the collection** – e.g.
   `02 Authentication/.resources/Get Access Token.resources/examples/200 Token Issued.example.yaml` and
   `06 Payment Initiation/.resources/Initiate Payment.resources/examples/202 OTP Pending.example.yaml`.
   A Postman mock server returns the example whose request best matches the incoming call.
2. **The OpenAPI contract** – `openapi/banksim.yaml` has schemas for every planned operation, so a mock can
   generate responses from it.

## Options

| Option | Where it runs | Notes |
| --- | --- | --- |
| Postman cloud mock server (from the collection) | Postman cloud | Needs the collection in a cloud workspace. Free plans have a monthly mock-call quota; check your plan's usage page. |
| Postman CLI `postman mock` (local) | your machine | Availability depends on your CLI version (`postman mock --help`). |
| Any OpenAPI mock tool (e.g. Prism) | your machine | Not installed in this project; add only if needed. |

## Adding a mock example

1. Add an `*.example.yaml` under the request's `.resources/<request>.resources/examples/` folder
   (`$kind: http-example`, with `request` and `response.statusCode/body`).
2. Make the body agree with the OpenAPI schema for that operation.
3. Run `npm run postman:lint`.

Mocks are a stand-in, not a substitute: once an endpoint is implemented, its Postman tests must pass against the real server.
