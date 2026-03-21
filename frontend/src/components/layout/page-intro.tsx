type PageIntroProps = {
  title: string
  description?: string
}

export function PageIntro({ title, description }: PageIntroProps) {
  return (
    <div className="space-y-2">
      <h1 className="text-foreground text-3xl font-semibold tracking-tight">
        {title}
      </h1>
      {description ? (
        <p className="text-muted-foreground max-w-2xl text-sm leading-relaxed md:text-base">
          {description}
        </p>
      ) : null}
    </div>
  )
}
