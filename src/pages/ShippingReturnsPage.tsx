import { Link } from 'react-router-dom';
import { MessageCircle, PackageCheck, RotateCcw, ShieldCheck, Truck } from 'lucide-react';
import { Seo } from '../components/Seo';
import {
  DEFECT_DAYS, FREE_SHIPPING_FROM, HANDLING_DAYS, POLICY_PATH, POLICY_UPDATED, RETURN_DAYS, SUPPORT_EMAIL, TRANSIT_DAYS,
} from '../config/policy';
import { WHATSAPP } from '../store/StoreContext';

const CARDS = [
  { Icon: Truck, t: `Frete grátis a partir de R$ ${FREE_SHIPPING_FROM}`, s: 'Abaixo disso, o frete é calculado e confirmado com você no WhatsApp antes do pagamento.' },
  { Icon: PackageCheck, t: `Entrega em ${TRANSIT_DAYS.min} a ${TRANSIT_DAYS.max} dias úteis`, s: `Depois da postagem (${HANDLING_DAYS.min} a ${HANDLING_DAYS.max} dias úteis após a confirmação do pagamento).` },
  { Icon: RotateCcw, t: `${RETURN_DAYS} dias para desistir`, s: 'Sem precisar explicar o motivo e sem custo de envio na devolução.' },
  { Icon: ShieldCheck, t: `${DEFECT_DAYS} dias de garantia legal`, s: 'Para defeito de fabricação, trocamos o produto ou devolvemos o valor.' },
];

const wa = (msg: string) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`;

export default function ShippingReturnsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 pb-10 pt-10 sm:px-6 sm:pt-16">
      <Seo
        title="Entrega, trocas e devoluções"
        description={`Frete grátis a partir de R$ ${FREE_SHIPPING_FROM}, entrega em ${TRANSIT_DAYS.min} a ${TRANSIT_DAYS.max} dias úteis e ${RETURN_DAYS} dias para desistir da compra. Veja a política da AirNext.`}
        path={POLICY_PATH}
      />
      <p className="text-[13px] font-semibold uppercase tracking-wider text-[#86868b]">Loja AirNext</p>
      <h1 className="mt-1 text-[36px] font-bold leading-[1.08] tracking-[-0.025em] sm:text-[48px]">Entrega, trocas e devoluções</h1>
      <p className="mt-4 text-[18px] leading-relaxed text-[#6e6e73]">Tudo que você precisa saber antes de comprar, em linguagem simples. Atualizado em {POLICY_UPDATED}.</p>

      <ul className="mt-10 grid gap-4 sm:grid-cols-2">
        {CARDS.map(({ Icon, t, s }) => (
          <li key={t} className="rounded-3xl bg-white p-6 ring-1 ring-black/[0.06]">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-ap-btn/10"><Icon size={20} className="text-ap-link" /></span>
            <p className="mt-4 text-[18px] font-semibold leading-snug">{t}</p>
            <p className="mt-1 text-[14px] leading-relaxed text-[#6e6e73]">{s}</p>
          </li>
        ))}
      </ul>

      <article className="mt-14 space-y-12 text-[16px] leading-relaxed text-[#424245]">
        <section aria-labelledby="entrega">
          <h2 id="entrega" className="text-[26px] font-bold tracking-tight text-[#1d1d1f]">Entrega e frete</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5">
            <li>Entregamos em todo o Brasil.</li>
            <li>Pedidos a partir de <strong>R$ {FREE_SHIPPING_FROM}</strong> têm frete grátis. Abaixo disso, informamos o valor do frete antes de você pagar.</li>
            <li>Após a confirmação do pagamento, postamos em <strong>{HANDLING_DAYS.min} a {HANDLING_DAYS.max} dias úteis</strong>. A entrega leva de <strong>{TRANSIT_DAYS.min} a {TRANSIT_DAYS.max} dias úteis</strong>, conforme a sua região.</li>
            <li>Produtos com personalização (logo, nome, foto) passam por aprovação da arte com você pelo WhatsApp, e o prazo de produção é combinado nessa conversa.</li>
            <li>Você recebe o código de rastreio assim que o pedido for postado.</li>
          </ul>
        </section>

        <section aria-labelledby="arrependimento">
          <h2 id="arrependimento" className="text-[26px] font-bold tracking-tight text-[#1d1d1f]">Desistência da compra ({RETURN_DAYS} dias)</h2>
          <p className="mt-3">Como a compra é feita pela internet, você pode desistir em até <strong>{RETURN_DAYS} dias corridos</strong> a partir do recebimento, conforme o art. 49 do Código de Defesa do Consumidor. Não precisa dar justificativa.</p>
          <ul className="mt-3 list-disc space-y-2 pl-5">
            <li>O produto deve estar sem uso, na embalagem original e, no caso de produtos com código de ativação, <strong>ainda não ativado</strong>.</li>
            <li>A AirNext paga o frete da devolução. Você recebe o valor pago de volta, incluindo o frete da compra, pelo mesmo meio de pagamento (Pix ou cartão).</li>
            <li>O reembolso é feito em até 10 dias após recebermos o produto de volta. No cartão, o estorno pode aparecer em uma ou duas faturas, conforme a operadora.</li>
          </ul>
        </section>

        <section aria-labelledby="personalizados">
          <h2 id="personalizados" className="text-[26px] font-bold tracking-tight text-[#1d1d1f]">Produtos personalizados</h2>
          <p className="mt-3">Itens feitos sob medida, com logo, nome ou foto do cliente, são produzidos especialmente para você e <strong>não têm o direito de desistência</strong> depois que a arte é aprovada. A garantia contra defeito continua valendo normalmente.</p>
        </section>

        <section aria-labelledby="defeito">
          <h2 id="defeito" className="text-[26px] font-bold tracking-tight text-[#1d1d1f]">Defeito e garantia</h2>
          <p className="mt-3">Se o produto chegar com defeito (por exemplo, a tag não lê no celular), você tem <strong>{DEFECT_DAYS} dias</strong> a partir do recebimento para avisar. Fazemos a troca por um novo ou devolvemos o valor. Antes, vale conferir se o NFC do celular está ligado ou testar o QR Code de reserva; nossa equipe ajuda nisso.</p>
          <p className="mt-3">Não cobre danos por mau uso, como quebra, calor excessivo ou corte da peça.</p>
        </section>

        <section aria-labelledby="como">
          <h2 id="como" className="text-[26px] font-bold tracking-tight text-[#1d1d1f]">Como pedir troca ou devolução</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5">
            <li>Fale com a gente pelo WhatsApp ou por e-mail, com o número do pedido.</li>
            <li>Enviamos a etiqueta de postagem sem custo para você.</li>
            <li>Assim que o produto chegar, confirmamos e fazemos a troca ou o reembolso.</li>
          </ol>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href={wa('Olá! Quero pedir troca ou devolução do meu pedido.')} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center gap-2 rounded-full bg-ap-btn px-7 text-[16px] font-semibold text-ap-btn-fg transition hover:bg-ap-btn-hover active:scale-95"><MessageCircle size={17} />Falar no WhatsApp</a>
            <a href={`mailto:${SUPPORT_EMAIL}`} className="inline-flex h-12 items-center rounded-full bg-white px-7 text-[16px] font-semibold text-[#1d1d1f] ring-1 ring-black/15 transition hover:bg-[#f5f5f7] active:scale-95">{SUPPORT_EMAIL}</a>
          </div>
        </section>

        <p className="text-[13px] text-[#86868b]">Veja também os <Link to="/termos-de-uso" className="text-ap-link hover:underline">Termos de uso</Link> e a <Link to="/politica-de-privacidade" className="text-ap-link hover:underline">Política de privacidade</Link>.</p>
      </article>
    </div>
  );
}
