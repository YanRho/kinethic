import { TrainingScreen } from "@/features/training/training-screen";

export default async function Page({
  params,
  searchParams,
}: PageProps<"/profiles/[profileId]/splits">) {
  const { profileId } = await params;
  const { split } = await searchParams;
  const initialSplitId = typeof split === "string" ? split : undefined;

  return (
    <TrainingScreen profileId={profileId} initialSplitId={initialSplitId} />
  );
}
