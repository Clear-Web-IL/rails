export async function register() {
  const password = process.env.RAILS_TEST_PASSWORD;
  if (
    process.env.NODE_ENV !== "development" ||
    process.env.NEXT_RUNTIME !== "nodejs" ||
    !password
  ) {
    return;
  }

  const { getInjection } = await import("./di/container");
  const accounts = getInjection("IAccountsRepository");
  const email = "customer@example.test";
  if (await accounts.getByEmail(email)) return;

  await accounts.create({
    email,
    phone: "",
    displayName: "Test Customer",
    passwordHash: await getInjection("IPasswordHasher").hash(password),
    roles: ["customer"],
    guest: false,
    createdAt: getInjection("IClockService").now(),
  });
}
