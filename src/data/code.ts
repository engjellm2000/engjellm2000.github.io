// Real excerpts from the public repositories, linked to the exact lines.
export type Excerpt = { file: string; lines: string; lang: "go" | "python" | "typescript"; code: string; url: string };

export const EXCERPTS: Excerpt[] = [
  {
    "file": "platform/idempotency/store.go",
    "lines": "39–73",
    "lang": "go",
    "code": "// ReplayOrReserve atomically creates or loads a scoped idempotency record.\n// A zero response status means the original request is still in progress.\nfunc ReplayOrReserve(tx pgx.Tx, ctx context.Context, principalID, endpoint, key, requestHash string) (Result, bool, bool, bool, error) {\n    tag, err := tx.Exec(ctx,\n        `INSERT INTO idempotency_records(principal_id,endpoint,idempotency_key,request_hash,response_status,response_body)\n         VALUES($1,$2,$3,$4,0,NULL)\n         ON CONFLICT(principal_id,endpoint,idempotency_key) DO NOTHING`,\n        principalID, endpoint, key, requestHash)\n    if err != nil {\n        return Result{}, false, false, false, err\n    }\n    if tag.RowsAffected() == 1 {\n        return Result{RequestHash: requestHash, Status: 0}, false, false, false, nil\n    }\n\n    var result Result\n    var status int\n    err = tx.QueryRow(ctx,\n        `SELECT request_hash,response_status,response_body\n           FROM idempotency_records\n          WHERE principal_id=$1 AND endpoint=$2 AND idempotency_key=$3\n          FOR UPDATE`,\n        principalID, endpoint, key).Scan(&result.RequestHash, &status, &result.Body)\n    if err != nil {\n        return Result{}, false, false, false, err\n    }\n    result.Status = status\n    if result.RequestHash != requestHash {\n        return result, false, true, false, nil\n    }\n    if result.Status == 0 {\n        return result, false, false, true, nil\n    }\n    return result, true, false, false, nil\n}",
    "url": "https://github.com/engjellm2000/pantreg-go-kafka-event-driven-microservices-platform/blob/main/platform/idempotency/store.go#L39-L73"
  },
  {
    "file": "internal/checkout/service.go",
    "lines": "59–127",
    "lang": "go",
    "code": "func (s *Service) Execute(ctx context.Context, sessionToken, idempotencyKey string, customerID int64, input commerce.CheckoutInput) (commerce.CheckoutResult, error) {\n    commerce.NormalizeCheckoutInput(&input)\n    if input.PaymentMethod == \"\" {\n        input.PaymentMethod = \"stripe\"\n    }\n    if !commerce.ValidCheckoutInput(input) {\n        return commerce.CheckoutResult{}, ErrInvalidInput\n    }\n    if err := s.validatePaymentMethod(input.PaymentMethod); err != nil {\n        return commerce.CheckoutResult{}, err\n    }\n    result, err := s.orders.CheckoutForCustomer(ctx, sessionToken, idempotencyKey, customerID, input)\n    if err != nil {\n        return commerce.CheckoutResult{}, err\n    }\n    if result.PaymentMethod != \"\" && result.PaymentMethod != input.PaymentMethod {\n        return commerce.CheckoutResult{}, ErrPaymentMethodChanged\n    }\n    if result.CheckoutURL != \"\" {\n        return result, nil\n    }\n\n\n    // … create the payment session for the chosen method (Stripe, transfer, invoice) …\n\n    if operationErr != nil {\n        if markErr := s.orders.MarkCheckoutSagaRetryable(ctx, result.OrderID, \"checkout preparation failed\"); markErr != nil {\n            return commerce.CheckoutResult{}, errors.Join(operationErr, fmt.Errorf(\"persist checkout retry state: %w\", markErr))\n        }\n        return commerce.CheckoutResult{}, operationErr\n    }\n    result.SagaStatus = \"awaiting_payment\"\n    return result, nil\n}",
    "url": "https://github.com/engjellm2000/mitte-marketplace/blob/main/internal/checkout/service.go#L59-L127"
  },
  {
    "file": "agent/guardrails.py",
    "lines": "38–51",
    "lang": "python",
    "code": "def validate_select_sql(sql: str) -> str:\n    \"\"\"Allow a single read-only SELECT/CTE query; reject comments and mutation.\"\"\"\n    normalized = sql.strip()\n    if not normalized:\n        raise GuardrailError(\"SQL cannot be empty\")\n    if \";\" in normalized.rstrip(\";\") or \"--\" in normalized or \"/*\" in normalized:\n        raise GuardrailError(\"Multiple statements and SQL comments are not allowed\")\n    first = re.match(r\"^\\s*([a-zA-Z]+)\", normalized)\n    if not first or first.group(1).upper() not in {\"SELECT\", \"WITH\"}:\n        raise GuardrailError(\"Only SELECT queries are allowed\")\n    forbidden = re.compile(r\"\\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|COPY|ATTACH|DETACH|INSTALL|LOAD|CALL|PRAGMA|EXPORT|IMPORT|VACUUM)\\b\", re.I)\n    if forbidden.search(normalized):\n        raise GuardrailError(\"Query contains a prohibited SQL operation\")\n    return normalized.rstrip(\";\")",
    "url": "https://github.com/engjellm2000/data-analyst-agent/blob/main/agent/guardrails.py#L38-L51"
  },
  {
    "file": "server/orders/src/queues/order.producer.ts",
    "lines": "9–26",
    "lang": "typescript",
    "code": "export const publishDirectMessage = async (\n  channel: Channel,\n  exchangeName: string,\n  routingKey: string,\n  message: string,\n  logMessage: string\n): Promise<void> => {\n  try {\n    if (!channel) {\n      channel = (await createConnection()) as Channel;\n    }\n    await channel.assertExchange(exchangeName, 'direct');\n    channel.publish(exchangeName, routingKey, Buffer.from(message));\n    log.info(logMessage);\n  } catch (error) {\n    log.log('error', 'OrderService OrderServiceProducer publishDirectMessage() method:', error);\n  }\n};",
    "url": "https://github.com/engjellm2000/ecommerce-app/blob/main/server/orders/src/queues/order.producer.ts#L9-L26"
  }
];
