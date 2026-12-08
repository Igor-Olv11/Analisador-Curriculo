import { FastifyReply, FastifyRequest } from 'fastify';
import { AppError } from '../../shared/errors/appError';
import { AnalysesService } from './analyses.service';
import { analysisIdParamSchema, createAnalysisBodySchema } from './analyses.schema';

export class AnalysesController {
  constructor(private readonly analysesService: AnalysesService) {}

  private getUserId(request: FastifyRequest): number {
    if (!request.authUser) {
      throw new AppError('Autenticação obrigatória.', 401, 'UNAUTHORIZED');
    }
    return request.authUser.userId;
  }

  create = async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = this.getUserId(request);

    if (request.isMultipart()) {
      let tituloVaga: string | undefined;
      let vagaTexto = '';
      let curriculoTexto: string | undefined;
      let arquivo:
        | { buffer: Buffer; filename: string; mimetype: string }
        | undefined;

      for await (const part of request.parts()) {
        if (part.type === 'file') {
          if (part.fieldname === 'curriculo' && part.filename) {
            const buffer = await part.toBuffer();
            arquivo = {
              buffer,
              filename: part.filename,
              mimetype: part.mimetype
            };
          } else {
            // Consome stream para não travar multipart
            await part.toBuffer();
          }
        } else {
          const val = String(part.value ?? '');
          if (part.fieldname === 'vaga_texto') vagaTexto = val;
          if (part.fieldname === 'curriculo_texto') curriculoTexto = val;
          if (part.fieldname === 'titulo_vaga') tituloVaga = val;
        }
      }

      const body = createAnalysisBodySchema.parse({
        titulo_vaga: tituloVaga,
        curriculo_texto: curriculoTexto,
        vaga_texto: vagaTexto
      });

      const result = await this.analysesService.createAnalysis({
        userId,
        tituloVaga: body.titulo_vaga,
        vagaTexto: body.vaga_texto,
        curriculoTexto: body.curriculo_texto,
        arquivo
      });

      return reply.status(result.cached ? 200 : 201).send(result);
    }

    const body = createAnalysisBodySchema.parse(request.body);
    const result = await this.analysesService.createAnalysis({
      userId,
      tituloVaga: body.titulo_vaga,
      vagaTexto: body.vaga_texto,
      curriculoTexto: body.curriculo_texto
    });

    return reply.status(result.cached ? 200 : 201).send(result);
  };

  list = async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = this.getUserId(request);
    const analyses = await this.analysesService.list(userId);
    return reply.status(200).send({ analyses });
  };

  getById = async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = this.getUserId(request);
    const { id } = analysisIdParamSchema.parse(request.params);
    const analysis = await this.analysesService.getById(userId, id);
    return reply.status(200).send({ analysis });
  };

  remove = async (request: FastifyRequest, reply: FastifyReply) => {
    const userId = this.getUserId(request);
    const { id } = analysisIdParamSchema.parse(request.params);
    const result = await this.analysesService.remove(userId, id);
    return reply.status(200).send(result);
  };
}
