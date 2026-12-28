import { redirect } from "next/navigation";

export default async function Page({
  params,
}: PageProps<"/profiles/[profileId]/workouts">) {
  const { profileId } = await params;

  redirect(`/profiles/${profileId}/splits`);
}
