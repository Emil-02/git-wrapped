import { Suspense } from "react";
import { CompareView } from "@/components/compare-view";
import { parseLocale } from "@/lib/i18n";

async function LocalizedCompare({ searchParams }: Pick<PageProps<"/compare">, "searchParams">) {
  const { lang, users } = await searchParams;
  return <CompareView locale={parseLocale(lang)} initialUsers={typeof users === "string" ? users : undefined} />;
}

export default function ComparePage({ searchParams }: PageProps<"/compare">) {
  return (
    <Suspense>
      <LocalizedCompare searchParams={searchParams} />
    </Suspense>
  );
}
