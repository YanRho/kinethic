import { redirect } from "next/navigation";

export default async function Page({
  params,
}: PageProps<"/profiles/[profileId]/splits/[splitId]/edit">) {
  const { profileId, splitId } = await params;

  redirect(`/profiles/${profileId}/splits?split=${splitId}`);
}
