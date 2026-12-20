import { jsonLdScriptProps } from "@/lib/schema";

export default function JsonLd({ data }: { data: unknown }) {
  return <script {...jsonLdScriptProps(data)} />;
}
