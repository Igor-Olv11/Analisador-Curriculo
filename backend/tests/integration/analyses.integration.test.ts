import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppContext, buildApp } from '../../src/app';

describe('Analyses pipeline, cache por hash, multipart e privacidade', () => {
  let ctx: AppContext;
  let tokenA = '';
  let tokenB = '';

  beforeAll(async () => {
    ctx = await buildApp({
      config: {
        DATABASE_URL: '',
        AI_PROVIDER: 'mock',
        SEED_DEMO: false
      },
      runSeed: false,
      logger: false
    });

    const regA = await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: { email: 'usera@example.com', senha: 'password123' }
    });
    tokenA = regA.json().token;

    const regB = await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: { email: 'userb@example.com', senha: 'password123' }
    });
    tokenB = regB.json().token;
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  it('analisa currículo, reaproveita cache por hash, isola usuários e permite apagar histórico', async () => {
    const aiSpy = vi.spyOn(ctx.aiService, 'analyzeResume');

    const payload = {
      titulo_vaga: 'Dev Backend Node.js',
      curriculo_texto:
        'Desenvolvedor Backend com 4 anos de experiência em Node.js, TypeScript, Fastify, PostgreSQL, Docker e testes automatizados.',
      vaga_texto:
        'Vaga Backend: Node.js, TypeScript, PostgreSQL, Redis, Docker e Kubernetes.'
    };

    // 1ª chamada: executa pipeline completo e salva
    const createRes = await ctx.app.inject({
      method: 'POST',
      url: '/api/analyses',
      headers: { authorization: `Bearer ${tokenA}` },
      payload
    });

    expect(createRes.statusCode).toBe(201);
    const body1 = createRes.json();
    expect(body1.cached).toBe(false);
    expect(body1.analysis.resultado_json.nota).toBeGreaterThanOrEqual(50);
    expect(body1.analysis.versao_prompt).toBe('v1.0.0');
    expect(aiSpy).toHaveBeenCalledTimes(1);

    // 2ª chamada idêntica: retorna do cache sem chamar AiService novamente
    const cachedRes = await ctx.app.inject({
      method: 'POST',
      url: '/api/analyses',
      headers: { authorization: `Bearer ${tokenA}` },
      payload
    });

    expect(cachedRes.statusCode).toBe(200);
    expect(cachedRes.json().cached).toBe(true);
    expect(cachedRes.json().analysis.id).toBe(body1.analysis.id);
    expect(aiSpy).toHaveBeenCalledTimes(1);

    // Usuário B não enxerga nem apaga análise do Usuário A
    const getByB = await ctx.app.inject({
      method: 'GET',
      url: `/api/analyses/${body1.analysis.id}`,
      headers: { authorization: `Bearer ${tokenB}` }
    });
    expect(getByB.statusCode).toBe(404);

    const delByB = await ctx.app.inject({
      method: 'DELETE',
      url: `/api/analyses/${body1.analysis.id}`,
      headers: { authorization: `Bearer ${tokenB}` }
    });
    expect(delByB.statusCode).toBe(404);

    // Usuário A lista e depois exclui sua análise (privacidade)
    const listA = await ctx.app.inject({
      method: 'GET',
      url: '/api/analyses',
      headers: { authorization: `Bearer ${tokenA}` }
    });
    expect(listA.json().analyses).toHaveLength(1);

    const delA = await ctx.app.inject({
      method: 'DELETE',
      url: `/api/analyses/${body1.analysis.id}`,
      headers: { authorization: `Bearer ${tokenA}` }
    });
    expect(delA.statusCode).toBe(200);
    expect(delA.json().deleted).toBe(true);

    const afterDel = await ctx.app.inject({
      method: 'GET',
      url: `/api/analyses/${body1.analysis.id}`,
      headers: { authorization: `Bearer ${tokenA}` }
    });
    expect(afterDel.statusCode).toBe(404);

    aiSpy.mockRestore();
  });

  it('suporta envio multipart com arquivo .txt', async () => {
    const boundary = '----VitestBoundary12345';
    const body = [
      `--${boundary}`,
      'Content-Disposition: form-data; name="titulo_vaga"',
      '',
      'Frontend React',
      `--${boundary}`,
      'Content-Disposition: form-data; name="vaga_texto"',
      '',
      'Procuramos Dev React com TypeScript, Tailwind CSS e testes unitários.',
      `--${boundary}`,
      'Content-Disposition: form-data; name="curriculo"; filename="cv.txt"',
      'Content-Type: text/plain',
      '',
      'Desenvolvedor Frontend com experiência em React, TypeScript, Tailwind CSS e Vitest.',
      `--${boundary}--`,
      ''
    ].join('\r\n');

    const res = await ctx.app.inject({
      method: 'POST',
      url: '/api/analyses',
      headers: {
        authorization: `Bearer ${tokenB}`,
        'content-type': `multipart/form-data; boundary=${boundary}`
      },
      payload: body
    });

    expect(res.statusCode).toBe(201);
    expect(res.json().analysis.titulo_vaga).toBe('Frontend React');
    expect(res.json().analysis.resultado_json.nota).toBeGreaterThanOrEqual(70);
  });
});
