const API_BASE_URL = "";

export interface User {
  id?: number;
  id_user?: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  role?: string;
  picture?: string;
  password?: string;
  created_at?: string;
  updated_at?: string;
  created_user?: string;
  updated_user?: string;
  status?: string;
}

export function getUserId(user: User): string {
  return user.id_user ?? String(user.id ?? "");
}

// ✅ Added credentials: 'include' to all requests
const fetchOptions = {
  headers: {
    "Content-Type": "application/json",
  },
  mode: "cors" as const,
  credentials: "include" as const, // ✅ sends cookie with every request
};

export const createUser = async (userData: Partial<User>): Promise<User> => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/users`, {
      ...fetchOptions,
      method: "POST",
      body: JSON.stringify(userData),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `HTTP ${response.status}: Failed to create user`);
    }

    return response.json();
  } catch (error) {
    console.error("createUser error:", error);
    throw error;
  }
};

export const getUsers = async (): Promise<User[]> => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/users`, {
      ...fetchOptions,
      method: "GET",
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: Failed to fetch users`);
    }

    const data = await response.json();

    if (Array.isArray(data)) return data;
    if (data.data && Array.isArray(data.data)) return data.data;
    if (data.users && Array.isArray(data.users)) return data.users;
    return [];
  } catch (error) {
    console.error("getUsers error:", error);
    throw error;
  }
};

export const updateUser = async (id: string | number, userData: Partial<User>): Promise<User> => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/users/${id}`, {
      ...fetchOptions,
      method: "PUT",
      body: JSON.stringify(userData),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `HTTP ${response.status}: Failed to update user`);
    }

    return response.json();
  } catch (error) {
    console.error("updateUser error:", error);
    throw error;
  }
};

export const deleteUser = async (id: string | number): Promise<void> => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/users/${id}`, {
      ...fetchOptions,
      method: "DELETE",
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `HTTP ${response.status}: Failed to delete user`);
    }
  } catch (error) {
    console.error("deleteUser error:", error);
    throw error;
  }
};