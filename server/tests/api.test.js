const os = require("os");
const path = require("path");
process.env.JWT_SECRET = "test-secret";
process.env.UPLOAD_DIR = path.join(os.tmpdir(), `hmm-test-uploads-${process.pid}`);
process.env.CLIENT_ORIGIN = "http://localhost:3000";

const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const { app, Business } = require("../app");
const mailer = require("../mailer");

let mongod;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create(); // in-memory DB, your real data is never touched
  await mongoose.connect(mongod.getUri());
  await Business.init(); // builds the unique email index
});

afterEach(async () => {
  await Business.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

const shop = (over = {}) => ({
  name: "Oman Perfumes",
  category: "Perfumes",
  whatsapp: "96899000987",
  email: "seller@example.com",
  password: "password123",
  ...over,
});

const register = (over) => request(app).post("/api/businesses").send(shop(over));

describe("Creating a shop (seller sign-up)", () => {
  test("creates the shop and returns a token", async () => {
    const res = await register();
    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.business.name).toBe("Oman Perfumes");
  });

  test("never returns the email or password hash", async () => {
    const res = await register();
    expect(res.body.business.email).toBeUndefined();
    expect(res.body.business.passwordHash).toBeUndefined();
  });

  test("stores a hashed password, not the plain one", async () => {
    await register();
    const saved = await Business.findOne().select("+passwordHash");
    expect(saved.passwordHash).toBeTruthy();
    expect(saved.passwordHash).not.toBe("password123");
  });

  test("rejects a password shorter than 8 characters", async () => {
    const res = await register({ password: "short" });
    expect(res.status).toBe(400);
  });

  test("rejects a missing email", async () => {
    const res = await register({ email: "" });
    expect(res.status).toBe(400);
  });

  test("rejects an invalid category", async () => {
    const res = await register({ category: "Cars" });
    expect(res.status).toBe(400);
  });

  test("rejects an invalid WhatsApp number", async () => {
    const res = await register({ whatsapp: "abc" });
    expect(res.status).toBe(400);
  });

  test("rejects a duplicate email with 409", async () => {
    await register();
    const res = await register({ name: "Another shop" });
    expect(res.status).toBe(409);
  });
});

describe("Seller login", () => {
  beforeEach(async () => {
    await register();
  });

  test("logs in with the right email and password", async () => {
    const res = await request(app)
      .post("/api/sellers/login")
      .send({ email: "seller@example.com", password: "password123" });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeTruthy();
    expect(res.body.business.email).toBeUndefined();
  });

  test("email is not case sensitive", async () => {
    const res = await request(app)
      .post("/api/sellers/login")
      .send({ email: "SELLER@Example.com", password: "password123" });
    expect(res.status).toBe(200);
  });

  test("rejects a wrong password", async () => {
    const res = await request(app)
      .post("/api/sellers/login")
      .send({ email: "seller@example.com", password: "wrong-password" });
    expect(res.status).toBe(401);
  });

  test("rejects an unknown email", async () => {
    const res = await request(app)
      .post("/api/sellers/login")
      .send({ email: "nobody@example.com", password: "password123" });
    expect(res.status).toBe(401);
  });
});

describe("Public shop pages", () => {
  test("GET /api/businesses/:id returns the shop without private fields", async () => {
    const created = await register();
    const id = created.body.business._id;
    const res = await request(app).get(`/api/businesses/${id}`);
    expect(res.status).toBe(200);
    expect(res.body.name).toBe("Oman Perfumes");
    expect(res.body.email).toBeUndefined();
    expect(res.body.passwordHash).toBeUndefined();
  });

  test("returns 404 for an id that does not exist", async () => {
    const res = await request(app).get(`/api/businesses/${new mongoose.Types.ObjectId()}`);
    expect(res.status).toBe(404);
  });

  test("returns 404 for a malformed id", async () => {
    const res = await request(app).get("/api/businesses/not-an-id");
    expect(res.status).toBe(404);
  });

  test("the list does not leak emails or password hashes", async () => {
    await register();
    const res = await request(app).get("/api/businesses");
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].email).toBeUndefined();
    expect(res.body[0].passwordHash).toBeUndefined();
  });
});

describe("Editing a shop", () => {
  test("requires a token", async () => {
    const created = await register();
    const res = await request(app)
      .put(`/api/businesses/${created.body.business._id}`)
      .send({ description: "Hacked" });
    expect(res.status).toBe(401);
  });

  test("a seller can update their own shop", async () => {
    const created = await register();
    const { token, business } = created.body;
    const res = await request(app)
      .put(`/api/businesses/${business._id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        description: "Fine oud and bakhoor",
        products: [{ name: "Oud oil", price: 12.5 }],
      });
    expect(res.status).toBe(200);
    expect(res.body.description).toBe("Fine oud and bakhoor");
    expect(res.body.products).toHaveLength(1);

    const page = await request(app).get(`/api/businesses/${business._id}`);
    expect(page.body.products[0].name).toBe("Oud oil");
  });

  test("a seller cannot edit someone else's shop", async () => {
    const a = await register();
    const b = await register({ name: "Home Cakes", category: "Desserts", email: "b@example.com" });
    const res = await request(app)
      .put(`/api/businesses/${b.body.business._id}`)
      .set("Authorization", `Bearer ${a.body.token}`)
      .send({ description: "Not yours" });
    expect(res.status).toBe(403);
  });

  test("rejects a negative product price", async () => {
    const created = await register();
    const res = await request(app)
      .put(`/api/businesses/${created.body.business._id}`)
      .set("Authorization", `Bearer ${created.body.token}`)
      .send({ products: [{ name: "Bad", price: -5 }] });
    expect(res.status).toBe(400);
  });
});

describe("Filtering by category", () => {
  test("returns only the shops of the requested category", async () => {
    await register();
    await register({ name: "Home Cakes", category: "Desserts", email: "cakes@example.com" });
    const res = await request(app).get("/api/businesses").query({ category: "Desserts" });
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].name).toBe("Home Cakes");
  });

  test("returns an empty list for a category with no shops", async () => {
    await register();
    const res = await request(app).get("/api/businesses").query({ category: "Skincare" });
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  test("rejects an unknown category with 400", async () => {
    const res = await request(app).get("/api/businesses").query({ category: "Cars" });
    expect(res.status).toBe(400);
  });
});

describe("Editing shop details", () => {
  const edit = (created, body) =>
    request(app)
      .put(`/api/businesses/${created.body.business._id}`)
      .set("Authorization", `Bearer ${created.body.token}`)
      .send(body);

  test("updates name, category, WhatsApp and location", async () => {
    const created = await register();
    const res = await edit(created, {
      name: "Oman Oud House",
      category: "Home decor",
      whatsapp: "96891234567",
      latitude: 23.588,
      longitude: 58.3829,
    });
    expect(res.status).toBe(200);
    expect(res.body.name).toBe("Oman Oud House");
    expect(res.body.category).toBe("Home decor");
    expect(res.body.whatsapp).toBe("96891234567");
    expect(res.body.latitude).toBe(23.588);
  });

  test("only changes the fields that were sent", async () => {
    const created = await register();
    const res = await edit(created, { name: "Renamed" });
    expect(res.status).toBe(200);
    expect(res.body.name).toBe("Renamed");
    expect(res.body.category).toBe("Perfumes");
    expect(res.body.whatsapp).toBe("96899000987");
  });

  test("rejects an invalid category or WhatsApp number", async () => {
    const created = await register();
    expect((await edit(created, { category: "Cars" })).status).toBe(400);
    expect((await edit(created, { whatsapp: "12" })).status).toBe(400);
  });

  test("cannot change the email or password through this route", async () => {
    const created = await register();
    await edit(created, { email: "evil@example.com", passwordHash: "x" });
    const saved = await Business.findById(created.body.business._id).select("+email +passwordHash");
    expect(saved.email).toBe("seller@example.com");
    expect(saved.passwordHash).not.toBe("x");
  });

  test("the seller can still log in after editing their shop", async () => {
    const created = await register();
    await edit(created, { name: "Renamed" });
    const res = await request(app)
      .post("/api/sellers/login")
      .send({ email: "seller@example.com", password: "password123" });
    expect(res.status).toBe(200);
  });
});

describe("Forgot / reset password", () => {
  let mailSpy;
  beforeEach(() => {
    mailSpy = jest.spyOn(mailer, "sendResetEmail").mockResolvedValue();
  });
  afterEach(() => mailSpy.mockRestore());

  const forgot = (email) => request(app).post("/api/sellers/forgot-password").send({ email });
  const reset = (token, password) => request(app).post("/api/sellers/reset-password").send({ token, password });
  const login = (password) =>
    request(app).post("/api/sellers/login").send({ email: "seller@example.com", password });
  const tokenFromMail = () => mailSpy.mock.calls[0][1].split("/").pop();

  test("sends a reset link to a registered email", async () => {
    await register();
    const res = await forgot("seller@example.com");
    expect(res.status).toBe(200);
    expect(mailSpy).toHaveBeenCalledTimes(1);
    expect(mailSpy.mock.calls[0][0]).toBe("seller@example.com");
    expect(mailSpy.mock.calls[0][1]).toContain("/seller/reset-password/");
  });

  test("answers ok for an unknown email without sending anything", async () => {
    const res = await forgot("nobody@example.com");
    expect(res.status).toBe(200);
    expect(mailSpy).not.toHaveBeenCalled();
  });

  test("stores only a hash of the token", async () => {
    await register();
    await forgot("seller@example.com");
    const saved = await Business.findOne().select("+resetTokenHash");
    expect(saved.resetTokenHash).toBeTruthy();
    expect(saved.resetTokenHash).not.toBe(tokenFromMail());
  });

  test("the link lets the seller choose a new password", async () => {
    await register();
    await forgot("seller@example.com");
    const res = await reset(tokenFromMail(), "brand-new-pass");
    expect(res.status).toBe(200);
    expect((await login("brand-new-pass")).status).toBe(200);
    expect((await login("password123")).status).toBe(401);
  });

  test("a link works only once", async () => {
    await register();
    await forgot("seller@example.com");
    const token = tokenFromMail();
    await reset(token, "brand-new-pass");
    const again = await reset(token, "another-pass-1");
    expect(again.status).toBe(400);
    expect(again.body.code).toBe("invalid_token");
  });

  test("rejects a wrong token", async () => {
    await register();
    const res = await reset("not-a-real-token", "brand-new-pass");
    expect(res.status).toBe(400);
    expect(res.body.code).toBe("invalid_token");
  });

  test("rejects an expired token", async () => {
    await register();
    await forgot("seller@example.com");
    await Business.updateOne({}, { resetTokenExpires: new Date(Date.now() - 1000) });
    const res = await reset(tokenFromMail(), "brand-new-pass");
    expect(res.status).toBe(400);
    expect(res.body.code).toBe("invalid_token");
  });

  test("rejects a short new password and keeps the link usable", async () => {
    await register();
    await forgot("seller@example.com");
    const token = tokenFromMail();
    const weak = await reset(token, "short");
    expect(weak.status).toBe(400);
    expect(weak.body.code).toBe("weak_password");
    expect((await reset(token, "long-enough-pass")).status).toBe(200);
  });
});

describe("Image upload", () => {
  const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64)]);

  const upload = (token, buf, filename = "photo.png", contentType = "image/png") => {
    const r = request(app).post("/api/uploads");
    if (token) r.set("Authorization", `Bearer ${token}`);
    return r.attach("image", buf, { filename, contentType });
  };

  test("requires a login", async () => {
    const res = await upload(null, PNG);
    expect(res.status).toBe(401);
  });

  test("saves a valid image and serves it back", async () => {
    const { body } = await register();
    const res = await upload(body.token, PNG);
    expect(res.status).toBe(201);
    expect(res.body.url).toMatch(/^\/uploads\/[a-f0-9]{32}\.png$/);
    const file = await request(app).get(res.body.url);
    expect(file.status).toBe(200);
    expect(file.headers["content-type"]).toMatch(/image\/png/);
  });

  test("rejects a file that is not really an image, whatever its name says", async () => {
    const { body } = await register();
    const res = await upload(body.token, Buffer.from("<script>alert(1)</script> not an image"), "evil.png", "image/png");
    expect(res.status).toBe(400);
  });

  test("rejects an image larger than 2 MB", async () => {
    const { body } = await register();
    const big = Buffer.concat([PNG, Buffer.alloc(2 * 1024 * 1024 + 10)]);
    const res = await upload(body.token, big);
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/2 MB/);
  });

  test("a seller can attach uploaded images to their shop and products", async () => {
    const { body } = await register();
    const shopImg = (await upload(body.token, PNG)).body.url;
    const prodImg = (await upload(body.token, PNG)).body.url;
    const res = await request(app)
      .put(`/api/businesses/${body.business._id}`)
      .set("Authorization", `Bearer ${body.token}`)
      .send({ image: shopImg, products: [{ name: "Oud oil", price: 5, image: prodImg }] });
    expect(res.status).toBe(200);
    expect(res.body.image).toBe(shopImg);
    expect(res.body.products[0].image).toBe(prodImg);
  });

  test("does not accept an outside URL as an image", async () => {
    const { body } = await register();
    const put = (payload) =>
      request(app)
        .put(`/api/businesses/${body.business._id}`)
        .set("Authorization", `Bearer ${body.token}`)
        .send(payload);
    expect((await put({ image: "http://evil.example/x.png" })).status).toBe(400);
    expect((await put({ products: [{ name: "X", image: "https://evil.example/y.png" }] })).status).toBe(400);
  });

  test("an empty string removes an image", async () => {
    const { body } = await register();
    const url = (await upload(body.token, PNG)).body.url;
    const put = (image) =>
      request(app)
        .put(`/api/businesses/${body.business._id}`)
        .set("Authorization", `Bearer ${body.token}`)
        .send({ image });
    await put(url);
    const res = await put("");
    expect(res.status).toBe(200);
    expect(res.body.image).toBe("");
  });
});
