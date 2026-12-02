"use client"

import { useSession, signOut } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Plus } from "lucide-react"
import { PageLoader, ProjectCardsSkeleton } from "@/components/ui/page-loader"
import { AppNav } from "@/components/ui/app-nav"
import { EmbedCodeDialog } from "@/components/embed-code-dialog"
import { toast } from "sonner"

interface Project {
    id: string
    name: string
    projectKey: string
    createdAt: string
}

export default function Dashboard() {
    const { data: session, status } = useSession()
    const router = useRouter()
    const [projects, setProjects] = useState<Project[]>([])
    const [loading, setLoading] = useState(true)
    const [newProjectName, setNewProjectName] = useState("")
    const [creating, setCreating] = useState(false)

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001/api"

    useEffect(() => {
        if (status === "unauthenticated") {
            router.push("/")
        }
    }, [status, router])

    useEffect(() => {
        if (session?.accessToken) {
            fetchProjects()
        }
    }, [session])

    const fetchProjects = async () => {
        try {
            const res = await fetch(`${apiUrl}/projects`, {
                headers: {
                    "Authorization": `Bearer ${session?.accessToken}`
                }
            })
            if (res.ok) {
                const data = await res.json()
                setProjects(data)
            }
        } catch (error) {
            console.error("Failed to fetch projects", error)
        } finally {
            setLoading(false)
        }
    }

    const createProject = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!newProjectName.trim()) return

        setCreating(true)
        try {
            const res = await fetch(`${apiUrl}/projects`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${session?.accessToken}`
                },
                body: JSON.stringify({ name: newProjectName })
            })

            if (res.ok) {
                const project = await res.json()
                setProjects([project, ...projects])
                setNewProjectName("")
            } else {
                const body = await res.json().catch(() => null)
                toast.error(body?.fields?.name ?? body?.error ?? "Failed to create project")
            }
        } catch (error) {
            console.error("Failed to create project", error)
            toast.error("Failed to create project")
        } finally {
            setCreating(false)
        }
    }

    if (status === "loading") {
        return <PageLoader message="Authenticating" />
    }

    return (
        <div className="flex min-h-screen flex-col bg-muted/20">
            <AppNav session={session} />

            <div className="flex flex-col px-4 py-6 sm:p-8">
                <header className="mb-8">
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Dashboard</h1>
                    <p className="text-muted-foreground sm:text-lg mt-0.5">Manage your projects and feedbacks.</p>
                </header>

                <div className="flex flex-col gap-8">
                    <Card className="w-full">
                        <CardHeader>
                            <CardTitle>Create Project</CardTitle>
                            <CardDescription>Start collecting feedback for a new app.</CardDescription>
                        </CardHeader>
                        <form onSubmit={createProject}>
                            <CardContent>
                                <div className="grid w-full items-center gap-4">
                                    <div className="flex flex-col space-y-1.5">
                                        <Label htmlFor="name">Project Name</Label>
                                        <Input
                                            id="name"
                                            placeholder="My Awesome App"
                                            value={newProjectName}
                                            onChange={(e) => setNewProjectName(e.target.value)}
                                        />
                                    </div>
                                </div>
                            </CardContent>
                            <CardFooter>
                                <Button type="submit" className="w-full mt-3" disabled={creating || !newProjectName.trim()}>
                                    {creating ? "Creating..." : <><Plus className="mr-2 h-4 w-4" /> Create Project</>}
                                </Button>
                            </CardFooter>
                        </form>
                    </Card>

                    {/* Existing Projects List */}
                    <div className="grid gap-6">
                        <h2 className="text-xl font-semibold">
                            Your Projects {!loading && `(${projects.length})`}
                        </h2>
                        {loading ? (
                            <ProjectCardsSkeleton />
                        ) : projects.length === 0 ? (
                            <div className="text-center py-12 border rounded-lg bg-background text-muted-foreground">
                                No projects yet. Create one to get started!
                            </div>
                        ) : (
                            <div className="grid gap-4">
                                {projects.map((project) => (
                                    <Card key={project.id}>
                                        <CardHeader className="pb-2">
                                            <div className="flex items-center justify-between">
                                                <CardTitle className="text-lg">{project.name}</CardTitle>
                                                <EmbedCodeDialog projectKey={project.projectKey} />
                                            </div>
                                            <CardDescription>Created on {new Date(project.createdAt).toLocaleDateString()}</CardDescription>
                                        </CardHeader>
                                        <CardContent>
                                            <div className="text-xs font-mono bg-muted/50 px-2 py-1 rounded w-fit text-muted-foreground">
                                                ID: {project.projectKey}
                                            </div>
                                        </CardContent>
                                        <CardFooter>
                                            <Button variant="secondary" size="sm" onClick={() => router.push(`/projects/${project.id}`)} className="w-full">
                                                View Feedbacks
                                            </Button>
                                        </CardFooter>
                                    </Card>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}
