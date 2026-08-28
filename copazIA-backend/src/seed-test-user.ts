import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { UsersService } from './modules/users/users.service';

async function bootstrap() {
  const email = process.env.SEED_ADMIN_EMAIL;
  const senhaRaw = process.env.SEED_ADMIN_PASSWORD;
  const nomeUsuario = process.env.SEED_ADMIN_USERNAME || 'Admin';

  if (!email?.trim() || !senhaRaw || senhaRaw.length < 12) {
    console.error(
      'Defina SEED_ADMIN_EMAIL e SEED_ADMIN_PASSWORD (mín. 12 caracteres) no ambiente antes de executar o seed.',
    );
    process.exit(1);
  }

  const app = await NestFactory.createApplicationContext(AppModule);
  const usersService = app.get(UsersService);

  try {
    const cargo = process.env.SEED_ADMIN_CARGO || 'Administrador';
    const existing = await usersService.buscarPorEmail(email);

    if (existing) {
      await usersService.atualizar(existing.id, {
        nomeUsuario,
        senha: senhaRaw,
        funcao: 'admin',
        cargo,
        estaAtivo: true,
      });
      console.log('Usuário administrador atualizado com sucesso (email em SEED_ADMIN_EMAIL).');
    } else {
      await usersService.criar({
        nomeUsuario,
        email,
        senha: senhaRaw,
        funcao: 'admin',
        cargo,
        estaAtivo: true,
      });
      console.log('Usuário administrador criado com sucesso (email em SEED_ADMIN_EMAIL).');
    }
  } catch (err) {
    console.error('Error creating user:', err);
    process.exitCode = 1;
  } finally {
    await app.close();
  }
}

bootstrap();
