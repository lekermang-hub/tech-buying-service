import { useEffect, useState } from "react";
import PageSEO from "@/components/seo/PageSEO";
import { AtomBadge, AtomButton, AtomCard, AtomHeading, AtomSlogan, AtomText } from "@/atom/design";
import { AtomOrb } from "@/atom/Orb";
import { AtomCommercialShell } from "@/atom/commercial/AtomCommercialShell";
import { ATOM_BRAIN_PROFILES } from "@/atom/visual/AtomBrainProfiles";
import { DIRECTIONS } from "@/atom/commercial/catalog";

type ManifestFile = { path: string; role: string };

export default function AtomPreview() {
  const [files, setFiles] = useState<ManifestFile[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/atom-ai/assets-manifest.json")
      .then((res) => res.json())
      .then((data) => setFiles(data.files ?? []))
      .catch(() => setError("Манифест изображений не загрузился."));
  }, []);

  return (
    <AtomCommercialShell title="ATOM — предпросмотр">
      <PageSEO title="ATOM — предпросмотр компонентов" description="Локальная страница предпросмотра компонентов и изображений ATOM." url="https://skypka24.com/reliseii/preview" />
      <section className="atom-commercial__section">
        <AtomHeading>Предпросмотр</AtomHeading>
        <AtomSlogan variant="primary" />
        <AtomOrb size="studio" />
        <div className="atom-commercial__actions">
          <AtomButton>Основная кнопка</AtomButton>
          <AtomButton tone="ghost">Вторичная кнопка</AtomButton>
          <AtomButton tone="voice">Голос</AtomButton>
        </div>
        <AtomCard>
          <AtomBadge>Карточка</AtomBadge>
          <AtomText>Проверка дизайн-системы: заголовок, текст, бейдж и кнопки.</AtomText>
        </AtomCard>
        <AtomHeading as="h2" size="lg">
          Профили мозга
        </AtomHeading>
        <div className="atom-commercial__chips">
          {ATOM_BRAIN_PROFILES.map((id) => (
            <AtomBadge key={id}>{id}</AtomBadge>
          ))}
        </div>
        <AtomHeading as="h2" size="lg">
          Направления
        </AtomHeading>
        <div className="atom-commercial__grid">
          {DIRECTIONS.map((item) => (
            <AtomCard key={item.id}>
              <img src={item.image} alt={item.name} />
              <AtomText>{item.name}</AtomText>
            </AtomCard>
          ))}
        </div>
        <AtomHeading as="h2" size="lg">
          Все изображения
        </AtomHeading>
        {error && <p className="atom-commercial__note">{error}</p>}
        <div className="atom-commercial__gallery">
          {files.map((item) => (
            <AtomCard key={item.path}>
              <img src={item.path} alt={item.path} />
              <AtomText>
                {item.role}: {item.path}
              </AtomText>
            </AtomCard>
          ))}
        </div>
      </section>
    </AtomCommercialShell>
  );
}
