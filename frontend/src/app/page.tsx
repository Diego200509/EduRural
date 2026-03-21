import { HomeLanding } from "@/components/home/home-landing"
import { getDashboardData } from "@/lib/home/dashboard-data"

export default async function Home() {
  const data = await getDashboardData()
  return <HomeLanding data={data} />
}
