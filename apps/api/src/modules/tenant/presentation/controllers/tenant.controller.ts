import { ConfirmTenantNameUseCase } from '../../application/use-cases/confirm-tenant-name.use-case';
import { ConfirmTenantNameDto } from '../dto/confirm-tenant-name.dto';
import {
  Body,
  ForbiddenException,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import { TenantMemberOrigin } from '../../domain/enums/tenant-member-origin.enum';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import {
  CurrentUser,
  JwtAuthGuard,
} from '../../../identity/infrastructure/auth';

import type { AuthenticatedUser } from '../../../identity/infrastructure/auth';

import { CreateTenantUseCase } from '../../application/use-cases/create-tenant/create-tenant.use-case';
import { AddTenantMemberUseCase } from '../../application/use-cases/add-tenant-member/add-tenant-member.use-case';
import { BlockTenantMemberUseCase } from '../../application/use-cases/block-tenant-member/block-tenant-member.use-case';
import { ListMyTenantsUseCase } from '../../application/use-cases/list-my-tenants.use-case';
import { ListTenantMembersUseCase } from '../../application/use-cases/list-tenant-members/list-tenant-members.use-case';
import { ListAvailableTenantUsersUseCase } from '../../application/use-cases/list-available-tenant-users/list-available-tenant-users.use-case';
import { CreateTenantMemberUserUseCase } from '../../application/use-cases/create-tenant-member-user/create-tenant-member-user.use-case';
import { UnblockTenantMemberUseCase } from '../../application/use-cases/unblock-tenant-member/unblock-tenant-member.use-case';
import { RemoveTenantMemberUseCase } from '../../application/use-cases/remove-tenant-member/remove-tenant-member.use-case';
import { UpdateTenantMemberRoleUseCase } from '../../application/use-cases/update-tenant-member-role/update-tenant-member-role.use-case';

import { CreateTenantDto } from '../dto/create-tenant.dto';
import { AddTenantMemberDto } from '../dto/add-tenant-member.dto';
import { MyTenantResponseDto } from '../dto/my-tenant-response.dto';
import { TenantMemberResponseDto } from '../dto/tenant-member-response.dto';
import { AvailableTenantUserResponseDto } from '../dto/available-tenant-user-response.dto';
import { CreateTenantMemberUserDto } from '../dto/create-tenant-member-user.dto';
import { UpdateTenantMemberRoleDto } from '../dto/update-tenant-member-role.dto';

import type { TenantContext } from '../interfaces/tenant-context.interface';

import { CurrentTenant } from '../decorators/tenant-context.decorator';
import { TenantContextGuard } from '../guards/tenant-context.guard';

/**
 * Controller responsável pelas operações HTTP relacionadas
 * ao contexto de Tenant do usuário autenticado.
 */
@ApiTags('Tenants')
@ApiBearerAuth('access-token')
@Controller('tenants')
@UseGuards(JwtAuthGuard)

export class TenantController {
  constructor(
    private readonly createTenantUseCase: CreateTenantUseCase,
    private readonly listMyTenantsUseCase: ListMyTenantsUseCase,
    private readonly listTenantMembersUseCase: ListTenantMembersUseCase,
    private readonly listAvailableTenantUsersUseCase: ListAvailableTenantUsersUseCase,
    private readonly createTenantMemberUserUseCase: CreateTenantMemberUserUseCase,
    private readonly addTenantMemberUseCase: AddTenantMemberUseCase,
    private readonly updateTenantMemberRoleUseCase: UpdateTenantMemberRoleUseCase,
    private readonly blockTenantMemberUseCase: BlockTenantMemberUseCase,
    private readonly unblockTenantMemberUseCase: UnblockTenantMemberUseCase,
    private readonly removeTenantMemberUseCase: RemoveTenantMemberUseCase,
    private readonly confirmTenantNameUseCase: ConfirmTenantNameUseCase,
  ) {}

  /**
   * Cria um novo Tenant para o usuário autenticado.
   *
   * O usuário autenticado é automaticamente definido como OWNER.
   *
   * Este endpoint não exige X-Tenant-Id porque o Tenant
   * ainda está sendo criado.
   */

  @Patch('confirm-name')
  @HttpCode(204)
  @UseGuards(TenantContextGuard)
  @ApiOperation({ summary: 'Confirmar o nome da empresa' })
  @ApiResponse({ status: 204, description: 'Nome confirmado.' })
  async confirmTenantName(
    @CurrentTenant() tenant: TenantContext,
    @Body() dto: ConfirmTenantNameDto,
  ): Promise<void> {
    if (tenant.role !== 'OWNER') {
      throw new ForbiddenException(
        'Somente o proprietário pode confirmar o nome da empresa.',
      );
    }

    await this.confirmTenantNameUseCase.execute({
      tenantId: tenant.tenantId,
      userId: tenant.userId,
      name: dto.name,
    });
  }


  /** Cria tenant após validar os dados recebidos. */
  @Post()
  @ApiOperation({
    summary: 'Criar Tenant',
    description:
      'Cria um novo Tenant e define o usuário autenticado como OWNER. A criação do Tenant e do proprietário ocorre de forma atômica.',
  })
  @ApiResponse({
    status: 201,
    description: 'Tenant criado com sucesso.',
  })
  @ApiResponse({
    status: 400,
    description: 'Dados inválidos para criação do Tenant.',
  })
  @ApiResponse({
    status: 401,
    description: 'Usuário não autenticado.',
  })
  @ApiResponse({
    status: 409,
    description: 'Já existe um Tenant utilizando o slug informado.',
  })
  async createTenant(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateTenantDto,
  ) {
    return this.createTenantUseCase.execute({
      name: dto.name,
      slug: dto.slug,
      ownerUserId: user.sub,
    });
  }

  /**
   * Lista os Tenants aos quais o usuário autenticado possui acesso.
   *
   * Este endpoint não exige X-Tenant-Id porque sua finalidade
   * é justamente permitir que o frontend descubra quais Tenants
   * podem ser selecionados como contexto ativo.
   */
  @Get('me')
  @ApiOperation({
    summary: 'Listar meus Tenants',
    description:
      'Retorna os Tenants ativos aos quais o usuário autenticado possui acesso.',
  })
  @ApiResponse({
    status: 200,
    description: 'Lista de Tenants disponíveis para o usuário.',
    type: MyTenantResponseDto,
    isArray: true,
  })
  @ApiResponse({
    status: 401,
    description: 'Usuário não autenticado.',
  })
  async findMyTenants(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<MyTenantResponseDto[]> {
    return this.listMyTenantsUseCase.execute(user.sub);
  }

  /**
   * Lista os membros do Tenant ativo.
   *
   * Este endpoint exige X-Tenant-Id e valida o vínculo
   * do usuário com o Tenant através do TenantContextGuard.
   */
  @Get('members')
  @UseGuards(TenantContextGuard)
  @ApiOperation({
    summary: 'Listar membros do Tenant',
    description:
      'Retorna todos os membros vinculados ao Tenant ativo. Requer X-Tenant-Id.',
  })
  @ApiResponse({
    status: 200,
    description: 'Lista de membros do Tenant.',
    type: TenantMemberResponseDto,
    isArray: true,
  })
  @ApiResponse({
    status: 401,
    description: 'Usuário não autenticado ou contexto do Tenant inválido.',
  })
  @ApiResponse({
    status: 403,
    description: 'Usuário não possui acesso ao Tenant.',
  })
  async listTenantMembers(
    @CurrentTenant() tenant: TenantContext,
  ): Promise<TenantMemberResponseDto[]> {
    return this.listTenantMembersUseCase.execute({
      tenantId: tenant.tenantId,
    });
  }

  /**
   * Lista usuários globais disponíveis para associação ao Tenant.
   *
   * Usuários sem vínculo com o Tenant ou cujo vínculo anterior
   * esteja com status REMOVED podem ser disponibilizados novamente.
   */
  @Get('members/available-users')
  @UseGuards(TenantContextGuard)
  @ApiOperation({
    summary: 'Listar usuários disponíveis para o Tenant',
    description:
      'Retorna usuários ativos da plataforma que ainda não possuem vínculo ativo com o Tenant. Usuários com vínculo REMOVED também podem ser reativados. Requer X-Tenant-Id.',
  })
  @ApiResponse({
    status: 200,
    description:
      'Lista de usuários disponíveis para associação ou reativação no Tenant.',
    type: AvailableTenantUserResponseDto,
    isArray: true,
  })
  @ApiResponse({
    status: 401,
    description: 'Usuário não autenticado ou contexto do Tenant inválido.',
  })
  @ApiResponse({
    status: 403,
    description: 'Usuário não possui acesso ao Tenant.',
  })
  async listAvailableTenantUsers(
    @CurrentTenant() tenant: TenantContext,
  ): Promise<AvailableTenantUserResponseDto[]> {
    if (tenant.origin === TenantMemberOrigin.TENANT_CREATED) {
      throw new ForbiddenException(
        'Você não tem permissão para administrar membros deste espaço.',
      );
    }

    return this.listAvailableTenantUsersUseCase.execute({
      tenantId: tenant.tenantId,
    });
  }

  /**
   * Cria um novo usuário e seu vínculo com o Tenant atual.
   * O vínculo recebe origem TENANT_CREATED e não poderá administrar
   * outros membros, independentemente do papel selecionado.
   */
  @Post('members/create-user')
  @UseGuards(TenantContextGuard)
  @ApiOperation({
    summary: 'Criar usuário dentro do Tenant',
    description:
      'Cria usuário e vínculo de forma atômica. Disponível somente para OWNER ou ADMIN com origem EXISTING_USER.',
  })
  @ApiResponse({ status: 201, description: 'Usuário criado e vinculado.' })
  @ApiResponse({ status: 403, description: 'Sem permissão ou limite do plano atingido.' })
  @ApiResponse({ status: 409, description: 'O e-mail já está cadastrado.' })
  async createTenantMemberUser(
    @CurrentTenant() tenant: TenantContext,
    @Body() dto: CreateTenantMemberUserDto,
  ) {
    if (
      tenant.origin === TenantMemberOrigin.TENANT_CREATED ||
      (tenant.role !== 'OWNER' && tenant.role !== 'ADMIN')
    ) {
      throw new ForbiddenException(
        'Você não tem permissão para administrar membros deste espaço.',
      );
    }

    return this.createTenantMemberUserUseCase.execute({
      tenantId: tenant.tenantId,
      userId: tenant.userId,
      name: dto.name,
      email: dto.email,
      password: dto.password,
      role: dto.role,
    });
  }

  /**
   * Adiciona um usuário existente da plataforma ao Tenant ativo.
   *
   * Também pode reativar um vínculo anteriormente removido.
   */
  @Post('members')
  @HttpCode(204)
  @UseGuards(TenantContextGuard)
  @ApiOperation({
    summary: 'Adicionar membro ao Tenant',
    description:
      'Adiciona um usuário existente da plataforma ao Tenant ativo ou reativa um vínculo REMOVED. Somente OWNER e ADMIN podem executar esta operação.',
  })
  @ApiResponse({
    status: 204,
    description: 'Membro adicionado ou reativado com sucesso.',
  })
  @ApiResponse({
    status: 403,
    description: 'Usuário sem permissão ou usuário alvo inativo.',
  })
  @ApiResponse({
    status: 404,
    description: 'Usuário alvo não encontrado.',
  })
  @ApiResponse({
    status: 409,
    description: 'Usuário já possui um vínculo ativo com o Tenant.',
  })
  async addTenantMember(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: AddTenantMemberDto,
  ): Promise<void> {
    await this.addTenantMemberUseCase.execute({
      tenantId: tenant.tenantId,
      userId: user.sub,
      memberUserId: dto.userId,
      role: dto.role,
    });
  }

  /**
   * Altera o papel de um membro do Tenant.
   *
   * A operação não retorna o recurso atualizado porque
   * o frontend recarrega a lista após a alteração.
   */
  @Patch('members/:memberId/role')
  @HttpCode(204)
  @UseGuards(TenantContextGuard)
  @ApiOperation({
    summary: 'Alterar papel de membro',
    description:
      'Altera o papel de um membro dentro do Tenant. Somente OWNER e ADMIN podem executar esta operação.',
  })
  @ApiParam({
    name: 'memberId',
    description: 'ID do vínculo TenantMember que terá o papel alterado.',
  })
  @ApiResponse({
    status: 204,
    description: 'Papel alterado com sucesso.',
  })
  @ApiResponse({
    status: 403,
    description: 'Usuário sem permissão ou operação não permitida.',
  })
  @ApiResponse({
    status: 404,
    description: 'Membro não encontrado.',
  })
  async updateTenantMemberRole(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: AuthenticatedUser,
    @Param('memberId') memberId: string,
    @Body() dto: UpdateTenantMemberRoleDto,
  ): Promise<void> {
    await this.updateTenantMemberRoleUseCase.execute({
      tenantId: tenant.tenantId,
      userId: user.sub,
      memberId,
      role: dto.role,
    });
  }

  /**
   * Bloqueia o acesso de um membro ao Tenant.
   *
   * O vínculo permanece persistido e continua ocupando uma vaga
   * no limite de usuários do plano.
   */
  @Post('members/:memberId/block')
  @HttpCode(204)
  @UseGuards(TenantContextGuard)
  @ApiOperation({
    summary: 'Bloquear membro do Tenant',
    description:
      'Bloqueia o acesso de um membro ao Tenant. Somente OWNER e ADMIN podem executar esta operação. O membro permanece vinculado ao Tenant e continua ocupando uma vaga no limite do plano.',
  })
  @ApiParam({
    name: 'memberId',
    description: 'ID do vínculo TenantMember que será bloqueado.',
  })
  @ApiResponse({
    status: 204,
    description: 'Membro bloqueado com sucesso.',
  })
  @ApiResponse({
    status: 403,
    description: 'Usuário sem permissão ou operação não permitida.',
  })
  @ApiResponse({
    status: 404,
    description: 'Membro não encontrado.',
  })
  async blockTenantMember(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: AuthenticatedUser,
    @Param('memberId') memberId: string,
  ): Promise<void> {
    await this.blockTenantMemberUseCase.execute({
      tenantId: tenant.tenantId,
      userId: user.sub,
      memberId,
    });
  }

  /**
   * Desbloqueia o acesso de um membro ao Tenant.
   */
  @Post('members/:memberId/unblock')
  @HttpCode(204)
  @UseGuards(TenantContextGuard)
  @ApiOperation({
    summary: 'Desbloquear membro do Tenant',
    description:
      'Restaura o acesso de um membro bloqueado ao Tenant. Somente OWNER e ADMIN podem executar esta operação.',
  })
  @ApiParam({
    name: 'memberId',
    description: 'ID do vínculo TenantMember que será desbloqueado.',
  })
  @ApiResponse({
    status: 204,
    description: 'Membro desbloqueado com sucesso.',
  })
  @ApiResponse({
    status: 403,
    description: 'Usuário sem permissão.',
  })
  @ApiResponse({
    status: 404,
    description: 'Membro não encontrado.',
  })
  async unblockTenantMember(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: AuthenticatedUser,
    @Param('memberId') memberId: string,
  ): Promise<void> {
    await this.unblockTenantMemberUseCase.execute({
      tenantId: tenant.tenantId,
      userId: user.sub,
      memberId,
    });
  }

  /**
   * Remove o acesso de um membro ao Tenant.
   *
   * A remoção é lógica: o vínculo permanece persistido
   * com status REMOVED para preservar seu histórico.
   *
   * Membros REMOVED deixam de ocupar uma vaga no plano.
   */
  @Post('members/:memberId/remove')
  @HttpCode(204)
  @UseGuards(TenantContextGuard)
  @ApiOperation({
    summary: 'Remover membro do Tenant',
    description:
      'Remove o acesso de um membro ao Tenant. Somente o OWNER pode executar esta operação. O vínculo permanece persistido com status REMOVED e deixa de ocupar uma vaga no limite do plano.',
  })
  @ApiParam({
    name: 'memberId',
    description: 'ID do vínculo TenantMember que será removido.',
  })
  @ApiResponse({
    status: 204,
    description: 'Membro removido com sucesso.',
  })
  @ApiResponse({
    status: 403,
    description: 'Usuário sem permissão ou operação não permitida.',
  })
  @ApiResponse({
    status: 404,
    description: 'Membro não encontrado.',
  })
  async removeTenantMember(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: AuthenticatedUser,
    @Param('memberId') memberId: string,
  ): Promise<void> {
    await this.removeTenantMemberUseCase.execute({
      tenantId: tenant.tenantId,
      userId: user.sub,
      memberId,
    });
  }
}
