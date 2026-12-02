import { Request, Response } from 'express';
import { ProjectService } from '../services/projectService.js';
import type { CreateProjectInput } from '../validation/schemas.js';

export const ProjectController = {
    async create(req: Request, res: Response) {
        try {
            if (!req.user) {
                return res.status(401).json({ error: 'Unauthorized' });
            }
            // Already validated and trimmed by validateBody(createProjectSchema).
            const { name } = req.body as CreateProjectInput;

            const project = await ProjectService.createProject(req.user.id, name);
            res.status(201).json(project);
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: 'Failed to create project' });
        }
    },

    async list(req: Request, res: Response) {
        try {
            if (!req.user) {
                return res.status(401).json({ error: 'Unauthorized' });
            }
            const projects = await ProjectService.getUserProjects(req.user.id);
            res.json(projects);
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: 'Failed to fetch projects' });
        }
    },

    async get(req: Request, res: Response) {
        try {
            if (!req.user) {
                return res.status(401).json({ error: 'Unauthorized' });
            }
            const { id } = req.params;
            const project = await ProjectService.getProjectById(id as string);

            if (!project) {
                return res.status(404).json({ error: 'Project not found' });
            }

            if (project.userId !== req.user.id) {
                return res.status(403).json({ error: 'Forbidden' });
            }

            res.json(project);
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: 'Failed to fetch project' });
        }
    },
};
