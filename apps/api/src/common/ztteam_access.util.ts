/**
 * ZTTeam Access: ADMIN được xem và quản lý toàn bộ Fanpage / Tài khoản FB / Website của mọi người dùng.
 * EDITOR chỉ thấy tài nguyên mình sở hữu (owner_user_id).
 */
export async function ztteam_isAdminUser(prisma: any, userId?: string | null): Promise<boolean> {
  if (!userId) return false;
  const user = await prisma.ztteam_users.findUnique({ where: { id: userId }, select: { role: true } });
  return user?.role === 'ADMIN';
}

/** Điều kiện lọc owner_user_id: rỗng với ADMIN, { owner_user_id } với người dùng thường */
export async function ztteam_ownerScope(prisma: any, userId?: string | null): Promise<{ owner_user_id?: string }> {
  return (await ztteam_isAdminUser(prisma, userId)) ? {} : { owner_user_id: userId as string };
}
