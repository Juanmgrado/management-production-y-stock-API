import { IsString, Matches, MaxLength } from "class-validator";
import { MAX_AVATAR_LENGTH } from "../../utills/consts.js";

export class UpdateAvatarDto {
  @IsString()
  @MaxLength(MAX_AVATAR_LENGTH)
  @Matches(/^data:image\/(png|jpeg|jpg|webp);base64,/, {
    message: "avatarUrl must be a base64 image data URL",
  })
  avatarUrl!: string;
}
