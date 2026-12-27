import { getInjection } from "@/di/container";

export default async function HomePage() {
  const health = await getInjection("IGetHealthController")();

  return (
    <main>
      <h1>Rails</h1>
      <p>Clean Architecture skeleton for the appointment booking product.</p>
      <p>
        Health: {health.status} at {health.checkedAt}
      </p>
    </main>
  );
}
