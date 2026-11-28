import { Link } from 'react-router-dom';
import {
  LegalLayout,
  LegalSectionBlock,
  LegalAccordion,
  LegalCard,
} from '../components/legal/LegalLayout';
import { DOCUMENT_META, DOCUMENT_VERSIONS, LEGAL_CONFIG } from '../config/legal';

const SECTIONS = [
  { id: 'sobre', label: 'Sobre a AirNext' },
  { id: 'empresa-nova', label: 'Somos uma empresa nova' },
  { id: 'conta', label: 'Sua conta' },
  { id: 'perfis', label: 'Seus perfis' },
  { id: 'qrcode', label: 'QR Codes e NFC' },
  { id: 'produtos', label: 'Produtos e serviços' },
  { id: 'pedidos', label: 'Pedidos e agendamentos' },
  { id: 'uso', label: 'Uso aceitável' },
  { id: 'conteudo', label: 'Conteúdo do usuário' },
  { id: 'pagamentos', label: 'Compras e pagamentos' },
  { id: 'dados-infra', label: 'Dados e hospedagem' },
  { id: 'encerramento', label: 'Suspensão e encerramento' },
  { id: 'ip', label: 'Propriedade intelectual' },
  { id: 'limitacoes', label: 'Limitações' },
  { id: 'alteracoes', label: 'Alterações' },
];

export default function TermsOfUsePage() {
  const meta = DOCUMENT_META.terms_of_use;

  return (
    <LegalLayout
      title={LEGAL_CONFIG.termsHeadline}
      subtitle={LEGAL_CONFIG.termsSubheadline}
      lastUpdated={meta.lastUpdated}
      version={DOCUMENT_VERSIONS.terms_of_use}
      sections={SECTIONS}
    >
      <LegalSectionBlock
        id="sobre"
        title="Sobre a AirNext"
        lead="A AirNext é uma plataforma de identidade digital que conecta o físico ao digital por meio de cartões, tags, NFC, QR Codes e perfis."
      >
        <p>
          Estes Termos regem o uso dos sites, aplicativos, painéis e produtos físicos associados à
          marca {LEGAL_CONFIG.companyName}. Ao criar uma conta ou usar os serviços, você concorda
          com estes Termos e com a{' '}
          <Link
            to="/politica-de-privacidade"
            className="font-medium text-zinc-900 underline-offset-2 hover:underline"
          >
            Política de Privacidade
          </Link>
          .
        </p>
        <p>
          Operado por <strong className="text-zinc-800">{LEGAL_CONFIG.legalName}</strong>
          {LEGAL_CONFIG.cnpj ? ` (CNPJ ${LEGAL_CONFIG.cnpj})` : ''}. Contato:{' '}
          <a
            href={`mailto:${LEGAL_CONFIG.supportEmail}`}
            className="font-medium text-zinc-900 underline-offset-2 hover:underline"
          >
            {LEGAL_CONFIG.supportEmail}
          </a>
          .
        </p>
        <p>
          A plataforma é gerida por <strong className="text-zinc-800">{LEGAL_CONFIG.dataControllerName}</strong>,{' '}
          {LEGAL_CONFIG.dataControllerRole}.
        </p>
      </LegalSectionBlock>

      <LegalSectionBlock
        id="empresa-nova"
        title="Somos uma empresa nova"
        lead="A AirNext é uma empresa nova no mercado, e queremos que você saiba o que isso significa na prática."
      >
        <ul className="list-disc space-y-2 pl-5">
          <li>Estamos em fase de crescimento: recursos, telas, planos e regras podem mudar, ser aprimorados ou, em alguns casos, ser descontinuados.</li>
          <li>Apesar do cuidado, podem ocorrer instabilidades, erros ou indisponibilidades temporárias. Não garantimos funcionamento ininterrupto nem livre de falhas.</li>
          <li>Mudanças relevantes serão comunicadas por esta página, pelo painel ou pelos canais de contato, com antecedência razoável sempre que possível.</li>
          <li>Sua opinião nos ajuda a melhorar. Dúvidas, problemas e sugestões podem ser enviados para {LEGAL_CONFIG.supportEmail}.</li>
          <li>Não deixe como único registro, em um perfil AirNext, informações de que você não possa abrir mão. Mantenha cópia das informações importantes.</li>
        </ul>
      </LegalSectionBlock>

      <LegalSectionBlock id="conta" title="Sua conta">
        <LegalAccordion
          items={[
            {
              title: 'Cadastro e segurança',
              content: (
                <p>
                  Você deve fornecer informações verdadeiras e manter a confidencialidade das
                  credenciais. Atividades realizadas na conta são de sua responsabilidade. Avise-nos
                  imediatamente em caso de uso não autorizado.
                </p>
              ),
            },
            {
              title: 'Dados da conta',
              content: (
                <p>
                  Para criar a conta pedimos nome, sobrenome, e-mail, telefone e, de forma opcional,
                  idade. Você se compromete a manter esses dados corretos e atualizados na área{' '}
                  <strong className="text-zinc-800">Minha conta</strong>. Eles servem para identificar
                  a conta, dar suporte e recuperar o acesso, e não aparecem no seu perfil público,
                  a menos que você os adicione ao perfil.
                </p>
              ),
            },
            {
              title: 'Idade, menores e quem gerencia',
              content: (
                <>
                  <p className="mb-2">
                    Menores de 18 anos só podem usar a AirNext com autorização e acompanhamento de
                    pai, mãe ou responsável legal, que responde pela conta e declara ter essa
                    autorização ao criá-la.
                  </p>
                  <p>
                    Você pode indicar quem gerencia a conta (você mesmo, um responsável, um familiar
                    ou cuidador, sua empresa ou outra pessoa). Quem gerencia age em seu nome, e a
                    titularidade e as responsabilidades da conta continuam com você ou com o
                    responsável legal indicado.
                  </p>
                </>
              ),
            },
            {
              title: 'Uma conta, vários produtos',
              content: (
                <p>
                  Uma conta pode estar associada a um ou mais produtos AirNext (cartões, tags etc.),
                  conforme o que você ativar e as regras comerciais vigentes.
                </p>
              ),
            },
          ]}
        />
      </LegalSectionBlock>

      <LegalSectionBlock
        id="perfis"
        title="Seus perfis"
        lead="Você controla o conteúdo e, quando disponível, a visibilidade do perfil."
      >
        <p>
          Perfis podem ser pessoais, empresariais, pet, kids, senior ou TEA. Informações públicas
          podem ser acessadas por quem tiver o link, QR ou NFC. Não publique dados excessivamente
          sensíveis. Em perfis Kids, Senior e TEA, o responsável deve decidir com cuidado o que
          compartilhar.
        </p>
      </LegalSectionBlock>

      <LegalSectionBlock
        id="qrcode"
        title="QR Codes e NFC"
        lead="O QR Code e a tag NFC levam as pessoas ao endereço do seu perfil."
      >
        <ul className="list-disc space-y-2 pl-5">
          <li>Qualquer pessoa que ler o QR Code ou aproximar o celular da tag NFC consegue abrir o seu perfil e ver o que você marcou como público. Pense em onde e para quem você o exibe.</li>
          <li>Você pode atualizar o conteúdo do perfil sem precisar trocar o QR Code ou a tag.</li>
          <li>Ao imprimir, compartilhar ou publicar seu QR Code (cartões, adesivos, vitrines, redes sociais), você é responsável por esse uso. Em perfis Pet, Kids, Senior e TEA, avalie com cuidado onde o código fica visível.</li>
          <li>A leitura depende de fatores fora do nosso controle: câmera e compatibilidade NFC do aparelho, capas metálicas, iluminação, qualidade da impressão e desgaste do material. Não garantimos a leitura em todos os dispositivos e situações.</li>
          <li>Se perder, tiver o produto roubado ou suspeitar de uso indevido, avise-nos pelos canais oficiais para que possamos orientar a desativação ou a substituição.</li>
          <li>É proibido usar QR Codes ou tags da AirNext para enganar pessoas, aplicar golpes (como phishing) ou direcionar para conteúdo ilegal. Podemos desativar códigos e perfis que violem estas regras.</li>
          <li>QR Codes impressos por terceiros ou gerados fora dos nossos canais são de responsabilidade de quem os produz. Teste sempre o código antes de usá-lo.</li>
        </ul>
      </LegalSectionBlock>

      <LegalSectionBlock id="produtos" title="Produtos e serviços">
        <p>
          Produtos físicos e digitais podem ser ativados com códigos fornecidos pela AirNext. O
          dispositivo NFC/QR frequentemente funciona como acesso ao perfil online, não como banco
          completo de dados. Podemos atualizar software, URLs e funcionalidades para melhorar o
          serviço.
        </p>
      </LegalSectionBlock>

      <LegalSectionBlock
        id="pedidos"
        title="Pedidos e agendamentos pelos perfis"
        lead="Catálogos e agendamentos são ferramentas; a venda e o atendimento são do estabelecimento."
      >
        <p>
          Perfis empresariais podem oferecer catálogo com pedido e agendamento de horário. Nesses casos, o
          estabelecimento é o único responsável por preços, estoque, prazos, entrega, cobrança, atendimento e
          confirmação de horários. A AirNext não é parte da compra nem do atendimento, não recebe pagamentos
          dessas transações e não garante a disponibilidade informada.
        </p>
        <p>
          O pedido ou agendamento é montado no perfil e enviado para o WhatsApp do estabelecimento, onde ele deve
          ser confirmado. Para agilizar próximos pedidos, nome, telefone e endereço informados podem ficar salvos
          apenas no navegador do próprio aparelho, e você pode apagá-los limpando os dados do navegador.
        </p>
      </LegalSectionBlock>

      <LegalSectionBlock id="uso" title="Uso aceitável">
        <div className="grid gap-3 sm:grid-cols-2">
          <LegalCard title="Permitido">
            Usar a plataforma para identidade digital legítima, networking, identificação de pets e
            comunicação assistida dentro da lei e destes Termos.
          </LegalCard>
          <LegalCard title="Não permitido">
            Fraude, spam, engenharia reversa abusiva, violação de direitos de terceiros, conteúdo
            ilegal, assédio, ou uso que comprometa a segurança da plataforma ou de outras pessoas.
          </LegalCard>
        </div>
      </LegalSectionBlock>

      <LegalSectionBlock id="conteudo" title="Conteúdo do usuário">
        <p>
          Você mantém a titularidade do conteúdo que envia, mas concede à AirNext licença para
          hospedar, exibir e processar esse conteúdo na medida necessária para prestar o serviço.
          Você garante que tem direitos sobre o que publica e que não viola a lei ou direitos de
          terceiros.
        </p>
      </LegalSectionBlock>

      <LegalSectionBlock id="pagamentos" title="Compras e pagamentos">
        <p>
          Valores, planos e condições de renovação serão informados no momento da compra ou no
          painel. Pagamentos podem ser processados por parceiros. Reembolsos seguem a política
          comercial e a legislação aplicável (incluindo CDC, quando couber).
        </p>
      </LegalSectionBlock>

      <LegalSectionBlock
        id="dados-infra"
        title="Dados, hospedagem e responsável"
        lead="Quem guarda e quem responde pelas suas informações."
      >
        <p>
          Os dados das contas e dos perfis são armazenados na infraestrutura do{' '}
          <strong className="text-zinc-800">{LEGAL_CONFIG.dataHost}</strong> e o site é hospedado na{' '}
          <strong className="text-zinc-800">{LEGAL_CONFIG.siteHost}</strong>. A gestão da plataforma é de{' '}
          <strong className="text-zinc-800">{LEGAL_CONFIG.dataControllerName}</strong>, {LEGAL_CONFIG.dataControllerRole}, e
          a {LEGAL_CONFIG.legalName} responde perante você pelo tratamento dos dados. Os detalhes estão na{' '}
          <Link
            to="/politica-de-privacidade"
            className="font-medium text-zinc-900 underline-offset-2 hover:underline"
          >
            Política de Privacidade
          </Link>
          .
        </p>
      </LegalSectionBlock>

      <LegalSectionBlock id="encerramento" title="Suspensão e encerramento">
        <p>
          Podemos suspender ou encerrar contas que violem estes Termos, a lei ou a segurança dos
          usuários. Você pode solicitar exclusão da conta pelos canais oficiais. Algumas informações
          podem ser retidas quando a lei exigir.
        </p>
      </LegalSectionBlock>

      <LegalSectionBlock id="ip" title="Propriedade intelectual">
        <p>
          Marcas, interfaces, software e materiais da AirNext são protegidos. Estes Termos não
          transferem propriedade intelectual a você, apenas o direito de uso conforme permitido.
        </p>
      </LegalSectionBlock>

      <LegalSectionBlock id="limitacoes" title="Limitações de responsabilidade">
        <p>
          Na máxima extensão permitida pela lei, a AirNext não se responsabiliza por danos indiretos,
          lucros cessantes ou perdas decorrentes de uso indevido do perfil, indisponibilidade
          temporária, ou conteúdo publicado por usuários. Nada nestes Termos limita direitos
          inegociáveis do consumidor.
        </p>
      </LegalSectionBlock>

      <LegalSectionBlock id="alteracoes" title="Alterações dos termos">
        <p>
          Podemos atualizar estes Termos. A versão vigente estará nesta página, com data e número de
          versão. Alterações relevantes podem exigir novo aceite. O uso continuado após a vigência
          das mudanças, quando permitido, constitui concordância, ressalvados direitos legais.
        </p>
        <p className="text-sm text-zinc-400">
          Versão {DOCUMENT_VERSIONS.terms_of_use} · {meta.lastUpdated}
        </p>
      </LegalSectionBlock>
    </LegalLayout>
  );
}
