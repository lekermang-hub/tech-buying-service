import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import PageSEO from "@/components/seo/PageSEO";
import {
  AtomBadge,
  AtomButton,
  AtomCard,
  AtomHeading,
  AtomPage,
  AtomText,
} from "@/atom/design";
import { DIRECTION_BY_ID, isDirectionId } from "@/atom/commercial/catalog";
import { setAtomHandoff } from "@/atom/commercial/handoff";
import "@/atom/commercial/commercial.css";

export default function AtomDirection() {
  const { direction } = useParams();
  const navigate = useNavigate();
  if (!isDirectionId(direction)) return <Navigate to="/reliseii" replace />;
  const item = DIRECTION_BY_ID[direction];

  const launch = (prompt?: string) => {
    setAtomHandoff({ text: prompt ?? item.prompts[0] });
    navigate("/atom");
  };

  return (
    <AtomPage className="atom-commercial">
      <PageSEO
        title={item.seoTitle}
        description={item.seoDescription}
        url={`https://skypka24.com${item.path}`}
        ogImage={`https://skypka24.com${item.image}`}
      />
      <div className="atom-commercial__wrap">
        <nav className="atom-commercial__nav">
          <Link to="/reliseii">ATOM</Link>
          <AtomBadge>{item.name}</AtomBadge>
        </nav>

        <section className="atom-commercial__hero">
          <img className="atom-commercial__direction-image" src={item.image} alt={item.name} />
          <div className="atom-commercial__hero-copy">
            <AtomHeading>{item.headline}</AtomHeading>
            <AtomText>{item.description}</AtomText>
            <p className="atom-commercial__note">{item.readinessNote}</p>
            <AtomButton onClick={() => launch()}>Запустить</AtomButton>
          </div>
        </section>

        <section className="atom-commercial__section">
          <AtomHeading as="h2" size="lg">
            Демонстрационные материалы
          </AtomHeading>
          <div className="atom-commercial__gallery">
            {item.demos.map((demo) => (
              <AtomCard key={demo.src}>
                <img src={demo.src} alt={item.name} />
                <AtomText>{demo.caption}</AtomText>
              </AtomCard>
            ))}
          </div>
        </section>

        <section className="atom-commercial__section">
          <AtomHeading as="h2" size="lg">
            Сценарии
          </AtomHeading>
          <ul>
            {item.scenarios.map((scenario) => (
              <li key={scenario}>{scenario}</li>
            ))}
          </ul>
        </section>

        <section className="atom-commercial__section">
          <AtomHeading as="h2" size="lg">
            Примеры запросов
          </AtomHeading>
          <div className="atom-commercial__grid">
            {item.prompts.map((prompt) => (
              <AtomCard key={prompt}>
                <AtomText>{prompt}</AtomText>
                <AtomButton tone="ghost" onClick={() => launch(prompt)}>
                  Открыть в ATOM
                </AtomButton>
              </AtomCard>
            ))}
          </div>
        </section>

        <section className="atom-commercial__section">
          <AtomHeading as="h2" size="lg">
            Мобильный вид
          </AtomHeading>
          <img className="atom-commercial__mobile-image" src={item.mobileImage} alt={`${item.name} mobile`} />
        </section>
      </div>
    </AtomPage>
  );
}
