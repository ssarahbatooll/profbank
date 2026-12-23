import { requireAdmin } from '@/server/admin/context'
import { adminRest } from '@/server/admin/rest'

export default async function AdminCommunityPage() {
  await requireAdmin('community.moderate')
  const posts = await adminRest<
    { id: string; username: string; body: string; created: string }[]
  >('pb_posts?select=id,username,body,created&order=created.desc&limit=100')
  return (
    <>
      <h1 className="pb-page-title">Discussions</h1>
      <section className="pb-panel">
        {posts.map((p) => (
          <article key={p.id} style={{ marginBottom: 16 }}>
            <p className="pb-helper">
              {p.username} · {new Date(p.created).toLocaleString()}
            </p>
            <p>{p.body}</p>
          </article>
        ))}
        {!posts.length && <p className="pb-helper">No discussion posts yet.</p>}
      </section>
    </>
  )
}