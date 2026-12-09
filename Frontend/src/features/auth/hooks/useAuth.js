import { useContext } from "react"
import { AuthContext } from "../auth.context"
import { login, register, logout } from "../services/auth.api"

export const useAuth = () => {
    const context = useContext(AuthContext)
    const { user, setUser, loading, setLoading, error, setError } = context

    const handleLogin = async ({ email, password }) => {
        setLoading(true)
        setError(null)
        try {
            const data = await login({ email, password })
            if (data?.user) {
                setUser(data.user)
                return true
            }
            return false
        } catch (err) {
            setError(err.response?.data?.message || "Invalid email or password")
            return false
        } finally {
            setLoading(false)
        }
    }

    const handleRegister = async ({ username, email, password }) => {
        setLoading(true)
        setError(null)
        try {
            const data = await register({ username, email, password })
            if (data?.user) {
                setUser(data.user)
                return true
            }
            return false
        } catch (err) {
            setError(err.response?.data?.message || "Registration failed")
            return false
        } finally {
            setLoading(false)
        }
    }

    const handleLogout = async () => {
        setLoading(true)
        setError(null)
        try {
            await logout()
            setUser(null)
        } catch (err) {
            setError(err.response?.data?.message || "Logout failed")
        } finally {
            setLoading(false)
        }
    }

    return { user, loading, error, setError, handleRegister, handleLogin, handleLogout }
}