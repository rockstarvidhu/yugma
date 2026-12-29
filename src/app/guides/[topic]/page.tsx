import Link from "next/link";
import { notFound } from "next/navigation";
import { StudioShell } from "@/components/studio/StudioShell";
import { PolicyLinks } from "@/components/storefront/PolicyLinks";
import { guides } from "@/lib/wedding-guides";
import { getStorefrontCatalogue } from "@/lib/storefront-catalogue";

type Props = { params: Promise<{ topic: string }> };
async function findGuide({ params }: Props) {
  const { topic } = await params;
  return guides.find((g) => g.slug === topic) ?? notFound();
}
export async function generateMetadata(props: Props) {
  const { title, description, slug, modified } = await findGuide(props);
  const url = "/guides/" + slug;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: "article",
      modifiedTime: modified,
    },
  };
}
export default async function Guide(props: Props) {
  const guide = await findGuide(props);
  const catalogue = getStorefrontCatalogue();
  return (
    <StudioShell
      title={guide.title}
      back={
        <Link href="/" className="studio-link">
          YUGMA home
        </Link>
      }
    >
      {guide.sections.map(([heading, copy]) => (
        <section className="studio-panel grid gap-3" key={heading}>
          <h2 className="font-editorial text-2xl">{heading}</h2>
          <p>{copy}</p>
        </section>
      ))}
      <section className="studio-panel grid gap-3">
        <h2 className="font-editorial text-2xl">Explore invitation designs</h2>
        {guide.designs.map((id) => {
          const item = catalogue.find((t) => t.templateId === id);
          return (
            item && (
              <Link
                className="studio-link justify-self-start"
                key={id}
                href={"/templates/" + id}
              >
                {item.name}
              </Link>
            )
          );
        })}
        <Link className="studio-link justify-self-start" href="/templates">
          All wedding invitation templates
        </Link>
      </section>
      <nav aria-label="More wedding guides" className="studio-panel grid gap-3">
        {guides
          .filter((g) => g !== guide)
          .map((g) => (
            <Link key={g.slug} className="underline" href={"/guides/" + g.slug}>
              {g.title}
            </Link>
          ))}
      </nav>
      <PolicyLinks publicPath={"/guides/" + guide.slug} />
    </StudioShell>
  );
}
