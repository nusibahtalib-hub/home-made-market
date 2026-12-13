const os = require("os");
const path = require("path");
process.env.JWT_SECRET = "test-secret";
process.env.CLIENT_ORIGIN = "http://localhost:3000";
process.env.UPLOAD_DIR = path.join(os.tmpdir(), `hmm-test-uploads-${process.pid}`);

const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const { app, Business } = require("../app");

let mongod;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create(); // temporary in-memory DB: your real data is never touched
  await mongoose.connect(mongod.getUri());
  await Business.init();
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

/* 1) Sign-up and login work, and private data never leaks */
test("a seller can sign up and log in, and the password and email stay private", async () => {
  const created = await register();
  expect(created.status).toBe(201);
  expect(created.body.token).toBeTruthy();
  expect(created.body.business.email).toBeUndefined();
  expect(created.body.business.passwordHash).toBeUndefined();

  const saved = await Business.findOne().select("+passwordHash");
  expect(saved.passwordHash).not.toBe("password123"); // stored hashed, never plain

  const ok = await request(app)
    .post("/api/sellers/login")
    .send({ email: "seller@example.com", password: "password123" });
  expect(ok.status).toBe(200);
  expect(ok.body.token).toBeTruthy();

  const wrong = await request(app)
    .post("/api/sellers/login")
    .send({ email: "seller@example.com", password: "wrong-password" });
  expect(wrong.status).toBe(401);

  const page = await request(app).get(`/api/businesses/${created.body.business._id}`);
  expect(page.status).toBe(200);
  expect(page.body.email).toBeUndefined();
  expect(page.body.passwordHash).toBeUndefined();
});

/* 2) Only the owner can edit a shop */
test("a seller can edit only their own shop", async () => {
  const a = await register();
  const b = await register({ name: "Home Cakes", category: "Desserts", email: "b@example.com" });
  const edit = (target, token, body) => {
    const r = request(app).put(`/api/businesses/${target.body.business._id}`).send(body);
    return token ? r.set("Authorization", `Bearer ${token}`) : r;
  };

  expect((await edit(a, null, { description: "No login" })).status).toBe(401);

  const own = await edit(a, a.body.token, { description: "Fine oud and bakhoor" });
  expect(own.status).toBe(200);
  expect(own.body.description).toBe("Fine oud and bakhoor");

  const other = await edit(b, a.body.token, { description: "Not yours" });
  expect(other.status).toBe(403);
  const untouched = await request(app).get(`/api/businesses/${b.body.business._id}`);
  expect(untouched.body.description).toBeUndefined();
});
