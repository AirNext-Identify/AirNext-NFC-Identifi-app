#!/usr/bin/env node
/**
 * AirNext — Teste de acesso "de fora" (só LEITURA, não altera nada).
 *
 * Faz o que um desconhecido faria: usa a chave PÚBLICA do site (anon key, que qualquer pessoa
 * encontra no código do navegador) e tenta ler as tabelas pela API do Supabase.
 * Opcionalmente repete como um CLIENTE COMUM logado (outra conta de teste sua), para ver se ele
 * enxerga dados de outros clientes.
 *
 * Uso (Node 18+; não precisa instalar nada):
 *   SUPABASE_URL="https://SEU-PROJETO.supabase.co" SUPABASE_ANON_KEY="eyJ..." node scripts/testar-acesso.mjs
 *
 * Opcional, para testar como cliente logado (use uma conta de teste que NÃO seja admin):
 *   TESTE_EMAIL="cliente.teste@email.com" TESTE_SENHA="..."
 *
 * Opcional: --permitir=products,app_settings   (tabelas que você SABE que podem ser públicas)
 *
 * Resultado: lista cada tabela com OK / ALERTA. Sai com código 1 se houver ALERTA.
 */
const URL_BASE = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const ANON = process.env.SUPABASE_ANON_KEY || '';
if (!URL_BASE || !ANON) {
  console.error('Faltou SUPABASE_URL e/ou SUPABASE_ANON_KEY (veja o topo deste arquivo).');
  process.exit(2);
}
const permitirArg = process.argv.find(a => a.startsWith('--permitir='));
const PERMITIDAS = new Set((permitirArg ? permitirArg.split('=')[1] : '').split(',').map(s => s.trim()).filter(Boolean));

// Tabelas que o site usa (tiradas do código) + nomes comuns que não deviam existir abertos.
const TABELAS = [
  'products', 'lots', 'visits', 'profiles', 'customer_profiles', 'orders', 'order_qr_codes', 'qr_stickers',
  'printed_labels', 'nfc_programming_records', 'renewals', 'subscriptions', 'user_consents', 'push_subscriptions',
  'feedbacks', 'site_feedbacks', 'site_feedback_settings', 'app_settings',
  'admin_notifications', 'admin_logs', 'admin_alerts',
  'fin_config', 'fin_expenses', 'fin_closings', 'fin_cash_moves', 'fin_manual_sales', 'fin_product_costs',
  'customers', 'leads', 'users',
];
const SENSIVEIS = /^(code|codigo|email|phone|telefone|whatsapp|cpf|cnpj|address|endereco|cep|user_id|serial|chip|token|endpoint|p256dh|auth|password|senha|secret|ip|programmed_by|programmed_by_name|chip_serial_number)/i;

async function api(path, token, extra = {}) {
  const res = await fetch(`${URL_BASE}/rest/v1/${path}`, {
    headers: { apikey: ANON, Authorization: `Bearer ${token}`, Prefer: 'count=exact', Range: '0-4', ...extra },
  });
  let body = null;
  try { body = await res.json(); } catch { /* sem corpo */ }
  const range = res.headers.get('content-range') || '';
  const total = Number((range.split('/')[1] || '').replace('*', '0')) || 0;
  return { status: res.status, body, total };
}

async function login(email, senha) {
  const res = await fetch(`${URL_BASE}/auth/v1/token?grant_type=password`, {
    method: 'POST', headers: { apikey: ANON, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: senha }),
  });
  const j = await res.json().catch(() => ({}));
  if (!j.access_token) throw new Error('Login de teste falhou: ' + (j.error_description || j.msg || res.status));
  return j.access_token;
}

async function testar(titulo, token) {
  console.log(`\n=== ${titulo} ===`);
  let alertas = 0;
  for (const t of TABELAS) {
    const r = await api(`${t}?select=*`, token);
    const rows = Array.isArray(r.body) ? r.body : [];
    if (r.status === 404 || (r.body && r.body.code === 'PGRST205')) continue; // tabela não existe/ não exposta
    if (r.status === 401 || r.status === 403 || (r.body && r.body.code === '42501')) {
      console.log(`  OK      ${t.padEnd(26)} bloqueada`);
      continue;
    }
    if (r.status >= 400) { console.log(`  ?       ${t.padEnd(26)} HTTP ${r.status} ${r.body?.message || ''}`); continue; }
    if (r.total === 0 && rows.length === 0) { console.log(`  OK      ${t.padEnd(26)} 0 linhas visíveis`); continue; }

    const total = r.total || rows.length;
    const sens = [...new Set(rows.flatMap(x => Object.keys(x || {})))].filter(k => SENSIVEIS.test(k));
    let motivo = '';
    if (t === 'products') {
      // produtos: só os ATIVOS deviam aparecer
      const nao = await api('products?select=code,status&status=neq.ATIVO', token);
      const n = nao.total || (Array.isArray(nao.body) ? nao.body.length : 0);
      if (n > 0) {
        alertas++;
        const exemplo = Array.isArray(nao.body) && nao.body[0] ? ` (ex.: código ${nao.body[0].code})` : '';
        console.log(`  ALERTA  ${t.padEnd(26)} ${n} plaquinha(s) NÃO ativada(s) visíveis${exemplo}`);
        continue;
      }
      console.log(`  OK      ${t.padEnd(26)} ${total} perfil(is) ativo(s) público(s)${sens.length ? ` — colunas sensíveis visíveis: ${sens.join(', ')}` : ''}`);
      if (sens.length) console.log(`          (dica: veja a FASE 2 do seguranca_products.sql para esconder ${sens.join(', ')})`);
      continue;
    }
    if (PERMITIDAS.has(t)) { console.log(`  OK*     ${t.padEnd(26)} ${total} linha(s) (permitida por você)`); continue; }
    alertas++;
    motivo = sens.length ? ` — colunas sensíveis: ${sens.join(', ')}` : '';
    console.log(`  ALERTA  ${t.padEnd(26)} ${total} linha(s) visíveis${motivo}`);
  }
  return alertas;
}

(async () => {
  let total = 0;
  total += await testar('COMO VISITANTE SEM LOGIN (só a chave pública)', ANON);
  if (process.env.TESTE_EMAIL && process.env.TESTE_SENHA) {
    const tk = await login(process.env.TESTE_EMAIL, process.env.TESTE_SENHA);
    total += await testar('COMO CLIENTE COMUM LOGADO (conta de teste)', tk);
    console.log('\n  Obs.: um cliente comum só deve ver o que é DELE e os perfis públicos. Se aparecer ALERTA em orders,');
    console.log('  customer_profiles, renewals etc. com linhas de outros clientes, há vazamento entre clientes.');
  } else {
    console.log('\n(Para testar também como cliente logado, defina TESTE_EMAIL e TESTE_SENHA de uma conta de teste.)');
  }
  console.log(total === 0 ? '\nRESULTADO: nenhum alerta.' : `\nRESULTADO: ${total} alerta(s). Veja as linhas ALERTA acima.`);
  process.exit(total === 0 ? 0 : 1);
})().catch(e => { console.error('Erro:', e.message); process.exit(2); });
