const API = "";

export interface Post {
  id_post?: number;
  title?: string;
  description?: string;
  images?: string[];
  videos?: string[];
  status?: "enabled" | "disabled";
  created_user?: string;
  updated_user?: string;
  created_at?: string;
  updated_at?: string;
}

export function getPostId(post: Post): number {
  return post.id_post ?? 0;
}

function normalizePost(p: Post): Post {
  return {
    ...p,
    images: Array.isArray(p.images) ? p.images : [],
    videos: Array.isArray(p.videos) ? p.videos : [],
    status: p.status ?? "enabled",
  };
}

export const createPost = async (data: FormData): Promise<Post> => {
  const res = await fetch(`${API}/api/posts`, {
    method: "POST",
    body: data,
    credentials: "include",
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    let msg = `HTTP ${res.status}`;
    try { const j = JSON.parse(text); msg = j.error || j.message || j.detail || msg; } catch { if (text) msg = text; }
    throw new Error(msg);
  }
  const json = await res.json();
  return normalizePost(Array.isArray(json) ? json[0] : json);
};

export const getPosts = async (): Promise<Post[]> => {
  const res = await fetch(`${API}/api/posts`, { credentials: "include" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const list: Post[] =
    Array.isArray(data)       ? data :
    Array.isArray(data.data)  ? data.data :
    Array.isArray(data.posts) ? data.posts : [];
  return list.map(normalizePost);
};

export const updatePost = async (id: number, data: Partial<Post>): Promise<Post> => {
  const res = await fetch(`${API}/api/posts/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    credentials: "include",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  const json = await res.json();
  return normalizePost(Array.isArray(json) ? json[0] : json);
};

export const updatePostWithMedia = async (id: number, data: FormData): Promise<Post> => {
  const res = await fetch(`${API}/api/posts/${id}`, {
    method: "PUT",
    body: data,
    credentials: "include",
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    let msg = `HTTP ${res.status}`;
    try { const j = JSON.parse(text); msg = j.error || j.message || j.detail || msg; } catch { if (text) msg = text; }
    throw new Error(msg);
  }
  const json = await res.json();
  return normalizePost(Array.isArray(json) ? json[0] : json);
};

export const deletePost = async (id: number): Promise<void> => {
  const res = await fetch(`${API}/api/posts/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
};