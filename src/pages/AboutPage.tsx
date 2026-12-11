import { Link } from 'react-router-dom';
import { LegalLayout, LegalSectionBlock, LegalCard } from '../components/legal/LegalLayout';
import { AIRNEXT_DEFINITION, AIRNEXT_HOW_IT_WORKS } from '../config/aiContent';
import { CATALOG_PRODUCTS, formatBRL } from '../config/catalog';
import { LEGAL_CONFIG } from '../config/legal';

const SECTIONS = [
  { id: 'o-que-e', label: 'O que é a AirNext' },
  { id: 'ideia', label: 'Uma árvore, um só tronco' },
  { id: 'o-que-reunir', label: 'O que você pode reunir' },
  { id: 'como-funciona', label: 'Como funciona' },
  { id: 'produtos', label: 'Escolha o que combina com você' },
  { id: 'privacidade', label: 'Privacidade e controle' },
  { id: 'empresa', label: 'A empresa e onde atendemos' },
];

const linkCls = 'font-medium text-zinc-900 underline-offset-2 hover:underline';

const CAMINHOS = [
  ['Link', 'para a bio do Instagram, WhatsApp, e-mail e qualquer divulgação.'],
  ['QR Code', 'para materiais impressos, vitrines e balcões.'],
  ['Cartões NFC', 'para se apresentar com um toque do celular.'],
  ['Tags e coleiras', 'para identificar pets, objetos e itens importantes.'],
  ['Pulseiras', 'para crianças, idosos e pessoas que precisam de cuidados especiais.'],
  ['Suportes de mesa e placas', 'para restaurantes, lojas, clínicas e consultórios.'],
];

const REUNIR = [
  ['Pessoas', 'contato, WhatsApp, redes sociais, portfólio, links e informações pessoais.'],
  ['Negócios', 'cardápio, catálogo, serviços, horários, endereço, Wi-Fi, Pix e avaliações no Google.'],
  ['Pets', 'contato do tutor, vacinas, saúde e informações para quem encontrar o animal.'],
  ['Cuidados especiais', 'identificação, saúde e contatos de emergência para quem cuida ou pode ajudar.'],
];

export default function AboutPage() {
  return (
    <LegalLayout
      title="Sobre a AirNext"
      subtitle="Todas as suas informações em uma só página, compartilhadas com um único link."
      lastUpdated="06/12/2026"
      version="2.0"
      sections={SECTIONS}
    >
      <LegalSectionBlock id="o-que-e" title="O que é a AirNext" lead={AIRNEXT_DEFINITION}>
        <p>
          Pense em quantos lugares você precisa para se apresentar: Instagram, WhatsApp, site, cardápio, catálogo,
          endereço, avaliações, PDFs. E se você tem um pet, onde ficam as vacinas e o contato para quando ele se perder?
          E quem precisa de cuidados especiais ou de assistência: onde quem cuida, ou quem pode ajudar, encontra as
          informações importantes na hora certa?
        </p>
        <p>
          A AirNext nasceu para responder a essas perguntas. Somos uma empresa brasileira de tecnologia, de Balneário
          Camboriú (SC), que permite a pessoas, negócios e pets criar um perfil digital, reunir tudo ali e compartilhar
          com apenas um link.
        </p>
      </LegalSectionBlock>

      <LegalSectionBlock
        id="ideia"
        title="Uma árvore com várias raízes e um só tronco"
        lead="As informações vêm de muitos lugares, mas ficam todas em um só: a sua página."
      >
        <p>Dali, elas chegam às pessoas por vários caminhos:</p>
        <ul className="list-disc space-y-1.5 pl-5">
          {CAMINHOS.map(([nome, desc]) => (
            <li key={nome}><strong>{nome}:</strong> {desc}</li>
          ))}
        </ul>
        <p>Você atualiza a página uma vez, e tudo o que está ligado a ela fica atualizado.</p>
      </LegalSectionBlock>

      <LegalSectionBlock id="o-que-reunir" title="O que você pode reunir">
        <ul className="list-disc space-y-1.5 pl-5">
          {REUNIR.map(([nome, desc]) => (
            <li key={nome}><strong>{nome}:</strong> {desc}</li>
          ))}
        </ul>
      </LegalSectionBlock>

      <LegalSectionBlock id="como-funciona" title="Como funciona">
        <ol className="list-decimal space-y-2 pl-5">
          {AIRNEXT_HOW_IT_WORKS.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <p>
          Todo produto físico tem também um QR Code de reserva, para celulares sem NFC.
        </p>
      </LegalSectionBlock>

      <LegalSectionBlock
        id="produtos"
        title="Escolha o que combina com você"
        lead="Cartões, tags, pulseiras, coleiras, suportes e placas para facilitar a escolha de acordo com o seu dia a dia ou o seu negócio."
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {CATALOG_PRODUCTS.map((p) => (
            <LegalCard key={p.id} title={p.name}>
              <p>{p.desc}</p>
              <p className="mt-2 text-sm text-zinc-700">
                {p.tag} · {formatBRL(p.price)} ·{' '}
                <Link to={`/produto/${p.id}`} className={linkCls}>
                  Ver produto
                </Link>
              </p>
            </LegalCard>
          ))}
        </div>
      </LegalSectionBlock>

      <LegalSectionBlock
        id="privacidade"
        title="Privacidade e controle"
        lead="Você escolhe o que aparece no perfil, para quem e por quanto tempo."
      >
        <p>
          Tratamos dados pessoais conforme a LGPD. Leia a{' '}
          <Link to="/politica-de-privacidade" className={linkCls}>Política de Privacidade</Link>, os{' '}
          <Link to="/termos-de-uso" className={linkCls}>Termos de Uso</Link> e a{' '}
          <Link to="/politica-de-cookies" className={linkCls}>Política de Cookies</Link>.
        </p>
      </LegalSectionBlock>

      <LegalSectionBlock id="empresa" title="A empresa e onde atendemos">
        <p>
          {LEGAL_CONFIG.legalName}. {LEGAL_CONFIG.tagline}
          {LEGAL_CONFIG.cnpj ? ` CNPJ ${LEGAL_CONFIG.cnpj}.` : ''}
          {LEGAL_CONFIG.address ? ` ${LEGAL_CONFIG.address}.` : ''}
        </p>
        <p>
          Atendemos Balneário Camboriú, Itajaí, Camboriú, Navegantes, Itapema, Florianópolis e região, com envio para
          todo o Brasil.
        </p>
        <p>
          Grandes oportunidades começam com boas conexões. <strong>AirNext: tudo conectado, tudo em um só lugar.</strong>
        </p>
        <p>
          Dúvidas ou parcerias? Veja a página de{' '}
          <Link to="/contato" className={linkCls}>Contato</Link>.
        </p>
      </LegalSectionBlock>
    </LegalLayout>
  );
}
