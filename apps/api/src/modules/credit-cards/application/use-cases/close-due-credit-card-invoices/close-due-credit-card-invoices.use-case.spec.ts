import { PrismaService } from '../../../../../infrastructure/database/prisma.service';
import { CloseDueCreditCardInvoicesUseCase } from './close-due-credit-card-invoices.use-case';

describe('CloseDueCreditCardInvoicesUseCase', () => {
  let prisma: any;
  let useCase: CloseDueCreditCardInvoicesUseCase;

  beforeEach(() => {
    prisma = {
      creditCardInvoice: {
        findMany: jest.fn().mockResolvedValue([]),
        updateMany: jest.fn().mockResolvedValue({ count: 0 }),
      },
    };

    useCase = new CloseDueCreditCardInvoicesUseCase(
      prisma as PrismaService,
    );
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('deve fechar faturas elegíveis separadamente por Espaço', async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-14T15:00:00.000Z'));

    prisma.creditCardInvoice.findMany.mockResolvedValue([
      { tenantId: 'tenant-1' },
      { tenantId: 'tenant-2' },
    ]);

    prisma.creditCardInvoice.updateMany
      .mockResolvedValueOnce({ count: 2 })
      .mockResolvedValueOnce({ count: 1 });

    const result = await useCase.execute();

    expect(result).toBe(3);

    expect(prisma.creditCardInvoice.findMany).toHaveBeenCalledWith({
      where: {
        status: 'OPEN',
        closingDate: {
          lte: new Date('2026-12-14T00:00:00.000Z'),
        },
      },
      select: {
        tenantId: true,
      },
      distinct: ['tenantId'],
    });

    expect(prisma.creditCardInvoice.updateMany).toHaveBeenNthCalledWith(
      1,
      {
        where: {
          tenantId: 'tenant-1',
          status: 'OPEN',
          closingDate: {
            lte: new Date('2026-12-14T00:00:00.000Z'),
          },
        },
        data: { status: 'CLOSED' },
      },
    );

    expect(prisma.creditCardInvoice.updateMany).toHaveBeenNthCalledWith(
      2,
      {
        where: {
          tenantId: 'tenant-2',
          status: 'OPEN',
          closingDate: {
            lte: new Date('2026-12-14T00:00:00.000Z'),
          },
        },
        data: { status: 'CLOSED' },
      },
    );
  });

  it('não deve fechar faturas antes do dia civil de fechamento em São Paulo', async () => {
    // 02:59 UTC ainda corresponde ao dia anterior em São Paulo.
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-14T02:59:59.000Z'));

    await useCase.execute();

    expect(prisma.creditCardInvoice.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          closingDate: {
            lte: new Date('2026-12-13T00:00:00.000Z'),
          },
        }),
      }),
    );

    expect(prisma.creditCardInvoice.updateMany).not.toHaveBeenCalled();
  });

  it('não deve executar atualizações quando não existem faturas elegíveis', async () => {
    await expect(useCase.execute()).resolves.toBe(0);

    expect(prisma.creditCardInvoice.updateMany).not.toHaveBeenCalled();
  });

  it('deve preservar faturas pagas, pois consulta e atualiza somente OPEN', async () => {
    await useCase.execute();

    expect(prisma.creditCardInvoice.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: 'OPEN',
        }),
      }),
    );
  });
});
