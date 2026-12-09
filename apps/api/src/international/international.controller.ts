import { Controller, Get, Query, Req } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { InternationalService } from './international.service';

@ApiTags('International Markets & Currencies')
@Controller('international')
export class InternationalController {
  constructor(private readonly internationalService: InternationalService) {}

  @Get('config')
  getConfig(@Req() req: { headers?: Record<string, string | string[] | undefined> }) {
    const rawHeader =
      req.headers?.['x-vercel-ip-country'] || req.headers?.['cf-ipcountry'];
    const detectedCountry = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;
    return this.internationalService.getInternationalConfig(detectedCountry);
  }

  @Get('countries')
  listCountries(@Query('region') region?: string) {
    return this.internationalService.listCountries(region);
  }

  @Get('currencies')
  listCurrencies() {
    return this.internationalService.listCurrencies();
  }

  @Get('jurisdiction-check')
  checkJurisdiction(@Query('country') country?: string) {
    return this.internationalService.resolveJurisdiction(country);
  }
}
