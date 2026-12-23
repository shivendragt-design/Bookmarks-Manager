import Library from "../library/Library";
import { destination } from "../library/destinations";

export default async function Page({ searchParams }: PageProps<"/">) {
  const { collection } = await searchParams;
  return (
    <Library
      initialPage={destination(
        typeof collection === "string" ? collection : null,
      )}
    />
  );
}
