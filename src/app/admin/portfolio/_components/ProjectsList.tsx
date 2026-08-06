'use client'

import Link from 'next/link'
import { Edit2, Eye, EyeOff, Image as ImageIcon, MapPin, Plus, Trash2, Users } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { useGold } from '@/hooks/useGold'
import { useConfirm } from '@/hooks/useConfirm'
import { EmptyState } from '@/components/admin/EmptyState'
import { getPortfolioIcon } from '@/lib/portfolioIcons'
import type { PortfolioCategory } from '@/types/portfolio'

export interface AdminPortfolioProject {
  id: number
  title: string
  category_id: number | null
  location: string | null
  guest_count: number | null
  hero_image_url: string | null
  is_published: boolean
  display_order: number
}

interface ProjectsListProps {
  projects: AdminPortfolioProject[]
  categories: PortfolioCategory[]
  onChanged: () => void
}

export function ProjectsList({ projects, categories, onChanged }: ProjectsListProps) {
  const gold = useGold()
  const { confirm, dialog } = useConfirm()

  const categoryById = new Map(categories.map((c) => [c.id, c]))

  async function togglePublished(project: AdminPortfolioProject) {
    const { error } = await supabase
      .from('portfolio_projects')
      .update({ is_published: !project.is_published })
      .eq('id', project.id)

    if (error) {
      toast.error(`Error updating project: ${error.message}`)
      return
    }
    toast.success(project.is_published ? 'Project unpublished' : 'Project published')
    onChanged()
  }

  async function handleDelete(project: AdminPortfolioProject) {
    const confirmed = await confirm({
      title: 'Delete project?',
      description: `This removes "${project.title}" and its gallery from the portfolio permanently.`,
      variant: 'danger',
      confirmLabel: 'Delete',
    })
    if (!confirmed) return

    const { error } = await supabase.from('portfolio_projects').delete().eq('id', project.id)

    if (error) {
      toast.error(`Error deleting project: ${error.message}`)
      return
    }
    toast.success('Project deleted')
    onChanged()
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <p className="text-sm text-foreground/40">
          {projects.length} project{projects.length !== 1 ? 's' : ''}
        </p>
        <Link
          href="/admin/portfolio/new"
          className="flex items-center gap-2 px-4 py-2 rounded-full text-[10px] uppercase tracking-wider font-bold text-black shrink-0"
          style={gold.getMetallicStyle()}
        >
          <Plus size={14} /> Add Project
        </Link>
      </div>

      {projects.length === 0 ? (
        <EmptyState
          icon={ImageIcon}
          title="No projects yet"
          description="Add your first project to show it on the public portfolio page"
          action={
            <Link
              href="/admin/portfolio/new"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-[10px] uppercase tracking-wider font-bold text-black"
              style={gold.getMetallicStyle()}
            >
              <Plus size={14} /> Add Project
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects
            .slice()
            .sort((a, b) => a.display_order - b.display_order)
            .map((project) => {
              const category = project.category_id
                ? categoryById.get(project.category_id)
                : undefined
              const CategoryIcon = getPortfolioIcon(category?.icon)
              return (
                <div
                  key={project.id}
                  className="rounded-xl border overflow-hidden"
                  style={{ borderColor: gold.colors.border }}
                >
                  <div className="relative aspect-[4/3] bg-foreground/5">
                    {project.hero_image_url ? (
                      <img
                        src={project.hero_image_url}
                        alt={project.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <ImageIcon size={28} className="text-foreground/20" />
                      </div>
                    )}
                    <span
                      className={`absolute top-2 left-2 text-[9px] px-2 py-0.5 rounded-full ${
                        project.is_published
                          ? 'bg-green-500/80 text-white'
                          : 'bg-black/60 text-white/70'
                      }`}
                    >
                      {project.is_published ? 'Published' : 'Draft'}
                    </span>
                  </div>

                  <div className="p-4">
                    <div className="flex items-center gap-1.5 mb-1">
                      <CategoryIcon size={12} style={{ color: gold.colors.light }} />
                      <span className="text-[10px] uppercase tracking-wider text-foreground/40">
                        {category?.name || 'Uncategorized'}
                      </span>
                    </div>
                    <h3 className="text-sm font-medium text-foreground mb-1 truncate">
                      {project.title}
                    </h3>
                    <div className="flex items-center gap-3 text-[10px] text-foreground/40 mb-3">
                      {project.location && (
                        <span className="flex items-center gap-1 truncate">
                          <MapPin size={10} /> {project.location}
                        </span>
                      )}
                      {project.guest_count != null && (
                        <span className="flex items-center gap-1 shrink-0">
                          <Users size={10} /> {project.guest_count}
                        </span>
                      )}
                    </div>

                    <div className="flex gap-1.5">
                      <button
                        onClick={() => togglePublished(project)}
                        className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-full text-[9px] uppercase tracking-wider border hover:bg-foreground/5 transition-colors"
                        style={{ borderColor: gold.colors.border }}
                      >
                        {project.is_published ? <EyeOff size={12} /> : <Eye size={12} />}
                        {project.is_published ? 'Unpublish' : 'Publish'}
                      </button>
                      <Link
                        href={`/admin/portfolio/${project.id}`}
                        className="p-1.5 rounded-full border hover:bg-foreground/5 transition-colors"
                        style={{ borderColor: gold.colors.border }}
                        aria-label="Edit"
                      >
                        <Edit2 size={14} className="text-foreground/50" />
                      </Link>
                      <button
                        onClick={() => handleDelete(project)}
                        className="p-1.5 rounded-full border hover:bg-danger/10 transition-colors"
                        style={{ borderColor: gold.colors.border }}
                        aria-label="Delete"
                      >
                        <Trash2 size={14} className="text-danger/70" />
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
        </div>
      )}

      {dialog}
    </div>
  )
}
