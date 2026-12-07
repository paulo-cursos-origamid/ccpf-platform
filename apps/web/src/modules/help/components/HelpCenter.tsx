"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { DashboardTutorialDemo } from "./DashboardTutorialDemo/DashboardTutorialDemo";
import { GettingStartedTutorialDemo } from "./GettingStartedTutorialDemo/GettingStartedTutorialDemo";
import { AccountsTutorialDemo } from "./AccountsTutorialDemo/AccountsTutorialDemo";
import { TransactionsTutorialDemo } from "./TransactionsTutorialDemo/TransactionsTutorialDemo";
import { CreditCardsTutorialDemo } from "./CreditCardsTutorialDemo/CreditCardsTutorialDemo";
import { PlanningTutorialDemo } from "./PlanningTutorialDemo/PlanningTutorialDemo";
import { CategoriesReportsTutorialDemo } from "./CategoriesReportsTutorialDemo/CategoriesReportsTutorialDemo";
import { SpacesTutorialDemo } from "./SpacesTutorialDemo/SpacesTutorialDemo";

import { FileText, Search } from "@/components/icons";

import { helpGuides } from "../data/help-guides";
import styles from "./HelpCenter.module.scss";

export function HelpCenter() {
  const [search, setSearch] = useState("");

  const normalizedSearch = search.trim().toLocaleLowerCase("pt-BR");

  const filteredGuides = useMemo(() => {
    if (!normalizedSearch) return helpGuides;

    return helpGuides.filter((guide) => {
      const sectionContent = guide.sections
        .map((section) => [
          section.title,
          ...(section.paragraphs ?? []),
          ...(section.steps ?? []),
          section.example ?? "",
          section.result ?? "",
          section.attention ?? "",
        ].join(" "))
        .join(" ");

      const searchableContent = [
        guide.title,
        guide.description,
        ...guide.topics,
        sectionContent,
      ].join(" ").toLocaleLowerCase("pt-BR");

      return searchableContent.includes(normalizedSearch);
    });
  }, [normalizedSearch]);

  function handlePrint() {
    window.print();
  }

  return (
    <main className={styles.page}>
      <header className={styles.hero}>
        <div className={styles.heroContent}>
          <span className={styles.eyebrow}>CENTRAL DE AJUDA</span>
          <h1>Como podemos ajudar?</h1>
          <p>
            Aprenda a utilizar o CCPF, organize suas finanças e consulte
            orientações práticas sobre cada funcionalidade.
          </p>

          <label className={styles.searchBox}>
            <Search size={20} aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Busque por assunto, recurso ou dúvida..."
              aria-label="Buscar conteúdo da Central de Ajuda"
            />
          </label>
        </div>

        <div className={styles.heroActions}>
          <button
            type="button"
            className={styles.printButton}
            onClick={handlePrint}
          >
            <FileText size={18} aria-hidden="true" />
            Imprimir / Salvar como PDF
          </button>
        </div>
      </header>

      <section className={styles.content} aria-labelledby="guides-title">
        <div className={styles.sectionHeader}>
          <div>
            <h2 id="guides-title">Guias de utilização</h2>
            <p>
              Conteúdo organizado para iniciantes e usuários experientes.
            </p>
          </div>
          <span className={styles.counter}>
            {filteredGuides.length} {filteredGuides.length === 1 ? "guia" : "guias"}
          </span>
        </div>

        {filteredGuides.length > 0 ? (
          <div className={styles.grid}>
            {filteredGuides.map((guide) => {
              const originalIndex = helpGuides.findIndex(
                (item) => item.id === guide.id,
              );

              return (
                <Link
                  key={guide.id}
                  href={`/help#${guide.id}`}
                  className={styles.guideCard}
                >
                  <span className={styles.number}>
                    {String(originalIndex + 1).padStart(2, "0")}
                  </span>
                  <h3>{guide.title}</h3>
                  <p>{guide.description}</p>
                  <span className={styles.topics}>
                    {guide.sections.length} seções · {guide.topics.length} assuntos
                  </span>
                  <span className={styles.readMore}>Acessar guia →</span>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className={styles.empty}>
            <h3>Nenhum conteúdo encontrado</h3>
            <p>
              Tente outro termo. A busca considera títulos, assuntos e o
              conteúdo detalhado dos guias.
            </p>
          </div>
        )}
      </section>

      <nav className={styles.quickNavigation} aria-label="Navegação dos guias">
        <h2>Ir diretamente para um guia</h2>
        <div className={styles.quickLinks}>
          {filteredGuides.map((guide) => (
            <a key={guide.id} href={`#${guide.id}`}>
              {guide.title}
            </a>
          ))}
        </div>
      </nav>

      <section className={styles.chapters} aria-label="Manual completo">
        {filteredGuides.map((guide) => {
          const originalIndex = helpGuides.findIndex(
            (item) => item.id === guide.id,
          );

          return (
            <article
              key={guide.id}
              id={guide.id}
              className={styles.chapter}
            >
              <span className={styles.chapterNumber}>
                GUIA {String(originalIndex + 1).padStart(2, "0")}
              </span>

              <h2>{guide.title}</h2>
              <p className={styles.chapterDescription}>
                {guide.description}
              </p>

              <div className={styles.chapterTopics}>
                <strong>O que você vai aprender</strong>
                <ul>
                  {guide.topics.map((topic) => (
                    <li key={topic}>{topic}</li>
                  ))}
                </ul>
              </div>

              {guide.images && guide.images.length > 0 && (
                <div className={styles.chapterImages}>
                  {guide.images.map((image) => (
                    <figure key={image.id} className={styles.chapterImage}>
                      <Image
                        src={image.src}
                        alt={image.alt}
                        width={1200}
                        height={675}
                        sizes="(max-width: 768px) 100vw, 900px"
                      />
                      <figcaption>{image.caption}</figcaption>
                    </figure>
                  ))}
                </div>
              )}

              {guide.id === "primeiros-passos" && (
                <GettingStartedTutorialDemo />
              )}

              {guide.id === "dashboard" && (
                <DashboardTutorialDemo />
              )}

              {guide.id === "contas" && (
                <AccountsTutorialDemo />
              )}

              {guide.id === "receitas-despesas" && (
                <TransactionsTutorialDemo />
              )}
              {guide.id === "cartoes" && (
                <CreditCardsTutorialDemo />
              )}
              {guide.id === "planejamento" && (
                <PlanningTutorialDemo />
              )}

              {guide.id === "categorias-relatorios" && (
                <CategoriesReportsTutorialDemo />
              )}

              {guide.id === "gestao-familiar" && (
                <SpacesTutorialDemo />
              )}

              <div className={styles.sections}>
                {guide.sections.map((section, sectionIndex) => (
                  <section
                    key={section.title}
                    className={styles.guideSection}
                  >
                    <h3>
                      {originalIndex + 1}.{sectionIndex + 1} {section.title}
                    </h3>

                    {section.paragraphs?.map((paragraph, index) => (
                      <p key={index}>{paragraph}</p>
                    ))}

                    {section.steps && (
                      <div className={styles.stepsBlock}>
                        <strong>Como fazer</strong>
                        <ol>
                          {section.steps.map((step, index) => (
                            <li key={index}>{step}</li>
                          ))}
                        </ol>
                      </div>
                    )}

                    {section.example && (
                      <div className={styles.example}>
                        <strong>Exemplo prático</strong>
                        <p>{section.example}</p>
                      </div>
                    )}

                    {section.result && (
                      <div className={styles.result}>
                        <strong>Resultado esperado</strong>
                        <p>{section.result}</p>
                      </div>
                    )}

                    {section.attention && (
                      <div className={styles.attention}>
                        <strong>Atenção</strong>
                        <p>{section.attention}</p>
                      </div>
                    )}
                  </section>
                ))}
              </div>

              <a className={styles.backToTop} href="#guides-title">
                Voltar ao início
              </a>
            </article>
          );
        })}
      </section>

      <footer className={styles.footer}>
        <p>
          Manual de utilização do CCPF. As funcionalidades e permissões
          disponíveis podem variar conforme o ambiente e o acesso do usuário.
        </p>
        <button type="button" onClick={handlePrint}>
          Imprimir / Salvar como PDF
        </button>
      </footer>
    </main>
  );
}
