import { MigrationInterface, QueryRunner } from "typeorm";

export class AddUserTokenVersion1796329031631 implements MigrationInterface {
    name = 'AddUserTokenVersion1796329031631'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "user" ADD "tokenVersion" integer NOT NULL DEFAULT '0'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "tokenVersion"`);
    }

}
