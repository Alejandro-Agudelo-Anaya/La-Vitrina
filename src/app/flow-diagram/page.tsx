import { AppProviders } from "@/components/providers/app-providers";
import { getMessages } from "@/i18n/messages";
import Page from "../[locale]/flow-diagram/page";
export default function SpanishPage() {
  return (
    <AppProviders locale="es" messages={getMessages("es")}>
      <Page params={Promise.resolve({ locale: "es" })} />
    </AppProviders>
  );
}
