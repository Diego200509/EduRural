import Link from "next/link"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export default function Home() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-zinc-50 px-4 py-16 dark:bg-black">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle className="text-xl">Deserción escolar rural</CardTitle>
          <CardDescription>
            MVP: registro de estudiantes con Next.js y API NestJS + MongoDB.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <Button asChild>
            <Link href="/estudiantes">Ir a registro de estudiantes</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
