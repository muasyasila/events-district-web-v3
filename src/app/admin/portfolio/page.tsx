'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useGold } from '@/hooks/useGold'
import { ProjectsList, type AdminPortfolioProject } from './_components/ProjectsList'
import { CategoriesManager } from './_components/CategoriesManager'
import type { PortfolioCategory } from '@/types/portfolio'

type Tab = 'projects' | 'categories'

export default function AdminPortfolioPage() {
  const gold = useGold()
  const [tab, setTab] = useState<Tab>('projects')
  const [projects, setProjects] = useState<AdminPortfolioProject[]>([])
  const [categories, setCategories] = useState<PortfolioCategory[]>([])
  const [loading, setLoading] = useState(true)

  async function fetchAll() {
    const [projectsRes, categoriesRes] = await Promise.all([
      supabase
        .from('portfolio_projects')
        .select(
          'id, title, category_id, location, guest_count, hero_image_url, is_published, display_order'
        )
        .order('display_order', { ascending: true }),
      supabase.from('portfolio_categories').select('*').order('display_order', { ascending: true }),
    ])

    if (!projectsRes.error && projectsRes.data) setProjects(projectsRes.data)
    if (!categoriesRes.error && categoriesRes.data) setCategories(categoriesRes.data)
    setLoading(false)
  }

  useEffect(() => {
    async function load() {
      await fetchAll()
    }
    load()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-light text-foreground">Portfolio</h1>
        <p className="text-foreground/40 text-sm mt-1">
          Manage the projects and categories shown on the public portfolio page
        </p>
      </div>

      <div className="flex gap-2 mb-6 border-b" style={{ borderColor: gold.colors.border }}>
        {(['projects', 'categories'] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-xs uppercase tracking-wider transition-colors border-b-2 -mb-px ${
              tab === t ? 'text-foreground' : 'text-foreground/40 hover:text-foreground/70'
            }`}
            style={{ borderColor: tab === t ? gold.colors.metallic : 'transparent' }}
          >
            {t === 'projects' ? 'Projects' : 'Categories'}
          </button>
        ))}
      </div>

      {tab === 'projects' ? (
        <ProjectsList projects={projects} categories={categories} onChanged={fetchAll} />
      ) : (
        <CategoriesManager categories={categories} onChanged={fetchAll} />
      )}
    </div>
  )
}
