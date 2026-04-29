import { ApiProperty } from '@nestjs/swagger';

export class SyncResponseDto {
  @ApiProperty({
    example: 'newAccessToken123...',
  })
  accessToken: string;
}
