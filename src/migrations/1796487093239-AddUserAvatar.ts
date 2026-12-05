import { MigrationInterface, QueryRunner } from "typeorm";

export class AddUserAvatar1796487093239 implements MigrationInterface {
    name = 'AddUserAvatar1796487093239'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "user" ADD "avatarUrl" text`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "avatarUrl"`);
    }

}
