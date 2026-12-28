import { Link } from "react-router-dom";
import PageSEO from "@/components/seo/PageSEO";
import Workspace from "@/atom/Workspace";
import { AtomCommercialShell } from "@/atom/commercial/AtomCommercialShell";
import { AtomText } from "@/atom/design";

export default function ReliseiiApp() {
  return (
    <AtomCommercialShell title="ATOM — рабочее пространство">
      <PageSEO
        title="ATOM — рабочее пространство"
        description="Рабочее пространство ATOM: текст, фото, голос и локальная память."
        url="https://skypka24.com/reliseii/app"
      />
      <AtomText>
        Здесь открывается тот же персональный интеллект, что и на экране <Link to="/atom">/atom</Link>. Второй голосовой
        контроллер не создаётся.
      </AtomText>
      <div className="atom-commercial__workspace">
        <Workspace />
      </div>
    </AtomCommercialShell>
  );
}
