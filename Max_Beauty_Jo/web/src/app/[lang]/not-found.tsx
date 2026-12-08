import Link from "@/components/Link";
import { getT } from "@/lib/locale-server";

export default async function NotFound() {
  const t = await getT();
  return (
    <div className="wrap">
      <div className="empty my-12 mx-0">
        <h1 className="page-title">{t.notFound.title}</h1>
        <p className="note">{t.notFound.text}</p>
        <div className="cta justify-center">
          <Link className="btn sm" href="/">{t.notFound.home}</Link>
          <Link className="btn ghost sm" href="/shop">{t.notFound.shop}</Link>
        </div>
      </div>
    </div>
  );
}
