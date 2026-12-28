import PageSEO from "@/components/seo/PageSEO";
import Workspace from "@/atom/Workspace";
import { useAtomPwa } from "@/atom/commercial/useAtomPwa";

export default function ReliseiiApp() {
  useAtomPwa(true);
  return (
    <>
      <PageSEO
        title="ATOM — рабочее пространство"
        description="Рабочее пространство ATOM: текст, фото, голос и локальная память."
        url="https://skypka24.com/reliseii/app"
      />
      <Workspace commercial />
    </>
  );
}
