/* authenticated smoke coverage for auth, orders, payments, and operators */
(async () => {
  const base = process.env.BASE_URL || "http://localhost:3001";
  const api = `${base}/api`;
  const adminPhone = process.env.SMOKE_ADMIN_PHONE || "+27100000000";
  const adminPassword = process.env.SMOKE_ADMIN_PASS || "admin123456";

  const results = [];
  let ok = true;

  function push(name, passed, status, detail) {
    results.push({
      name,
      passed,
      status: status || null,
      detail: detail || "",
    });
    if (!passed) ok = false;
  }

  async function req(name, method, url, body, token, expectedStatuses) {
    try {
      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });

      let json = null;
      try {
        json = await res.json();
      } catch {
        json = null;
      }

      const expected = expectedStatuses || [200];
      const passed = expected.includes(res.status);
      push(name, passed, res.status, passed ? "" : JSON.stringify(json || {}));
      return { res, json };
    } catch (e) {
      push(name, false, null, e && e.message ? e.message : "request failed");
      return { res: null, json: null };
    }
  }

  // 1) Auth login (admin)
  const login = await req(
    "auth: login",
    "POST",
    `${api}/auth/login`,
    { phone: adminPhone, password: adminPassword },
    null,
    [200, 401],
  );

  let token = login.json && login.json.token;
  let user = login.json && login.json.user;

  // 2) Fallback: register temporary customer if admin login fails
  if (!token) {
    const phone = `+2783${Math.floor(1000000 + Math.random() * 8999999)}`;
    const register = await req(
      "auth: register fallback user",
      "POST",
      `${api}/auth/register`,
      {
        name: "Smoke Customer",
        phone,
        password: "SmokePass123",
        role: "CUSTOMER",
      },
      null,
      [201],
    );

    if (register.json && register.json.token) {
      token = register.json.token;
      user = register.json.user;
    }
  }

  if (!token || !user || !user.id) {
    push(
      "auth: token available",
      false,
      null,
      "Could not obtain auth token/user",
    );
  } else {
    push("auth: token available", true, 200, "");
  }

  // 2.5) Fetch admin's business (for businessId in order creation)
  let businessId = null;
  if (token && user && user.id) {
    const bizResp = await req(
      "operators: get business",
      "GET",
      `${api}/operators/${user.id}/business`,
      null,
      token,
      [200, 404],
    );
    businessId = bizResp.json && bizResp.json.id ? bizResp.json.id : null;
  }

  // 3) Orders: list
  const listOrders = await req(
    "orders: list",
    "GET",
    `${api}/orders`,
    null,
    token,
    [200],
  );

  // 4) Orders: create with authenticated user
  const pickupTime = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  const createOrder = await req(
    "orders: create",
    "POST",
    `${api}/orders`,
    {
      customerId: user && user.id,
      ...(businessId ? { businessId } : {}),
      pickupAddress: "123 Smoke Street, Johannesburg",
      pickupTime,
      paymentMethod: "ONLINE",
      pickupType: "PICKUP",
      items: [{ serviceType: "WASH_FOLD", quantity: 2, price: 120 }],
      notes: "Authenticated smoke order",
    },
    token,
    [201],
  );

  const createdOrderAmount =
    (createOrder.json &&
      createOrder.json.data &&
      (createOrder.json.data.totalAmount || createOrder.json.data.price)) ||
    null;

  const createdOrderId =
    (createOrder.json && createOrder.json.data && createOrder.json.data.id) ||
    (Array.isArray(listOrders.json && listOrders.json.data) &&
      listOrders.json.data.length > 0 &&
      listOrders.json.data[0].id) ||
    null;

  // 5) Orders: fetch one
  if (createdOrderId) {
    await req(
      "orders: get by id",
      "GET",
      `${api}/orders/${createdOrderId}`,
      null,
      token,
      [200],
    );
  } else {
    push(
      "orders: get by id",
      false,
      null,
      "No order id available from create/list",
    );
  }

  // 6) Payments: get payment info by order
  if (createdOrderId) {
    await req(
      "payments: get by order",
      "GET",
      `${api}/payments/order/${createdOrderId}`,
      null,
      token,
      [200],
    );

    await req(
      "payments: initiate",
      "POST",
      `${api}/payments/initiate`,
      {
        orderId: createdOrderId,
        amount: Number(createdOrderAmount || 240),
        paymentMethod: "PAYFAST",
      },
      token,
      [201, 200],
    );

    // 6b) Invoice PDF: generate PDF for the created order
    await req(
      "invoices: pdf download",
      "GET",
      `${api}/invoices/${createdOrderId}/pdf`,
      null,
      token,
      [200],
    );
  } else {
    push("payments: get by order", false, null, "No order id available");
    push("payments: initiate", false, null, "No order id available");
    push("invoices: pdf download", false, null, "No order id available");
  }

  // 7) Operators: verify phone and signup
  const operatorPhone = `+2782${Math.floor(1000000 + Math.random() * 8999999)}`;

  await req(
    "operators: verify phone",
    "POST",
    `${api}/operators/verify-phone`,
    { phone: operatorPhone },
    token,
    [200],
  );

  const operatorSignup = await req(
    "operators: signup",
    "POST",
    `${api}/operators/signup`,
    {
      businessName: "Smoke Laundry",
      ownerName: "Smoke Operator",
      phone: operatorPhone,
      email: `smoke.${Date.now()}@example.com`,
      location: "Johannesburg",
      city: "Johannesburg",
      whatsappPhone: operatorPhone,
      password: "SmokePass123",
      confirmPassword: "SmokePass123",
    },
    token,
    [201, 409],
  );

  if (operatorSignup.res && operatorSignup.res.status === 201) {
    push("operators: signup created", true, 201, "");
  } else if (operatorSignup.res && operatorSignup.res.status === 409) {
    push("operators: signup created", true, 409, "Already registered");
  } else {
    push(
      "operators: signup created",
      false,
      operatorSignup.res && operatorSignup.res.status,
      "Unexpected signup response",
    );
  }

  const summary = results.map((r) => ({
    check: r.name,
    ok: r.passed,
    status: r.status,
    detail: r.detail,
  }));

  console.table(summary);

  if (!ok) {
    process.exit(1);
  }
})();
