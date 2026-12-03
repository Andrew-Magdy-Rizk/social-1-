import { AppError } from '../../shared/errors/app-error.js';
import { UserRepository } from '../users/user.repository.js';
import { PostRepository } from './post.repository.js';
import type { PostRecord } from './post.model.js';
import type { PostResponseDto } from './post.dto.js';

export class PostService {
  constructor(private readonly posts = new PostRepository(), private readonly users = new UserRepository()) {}
  private dto(post: PostRecord): PostResponseDto { return { id: String(post._id), authorId: String(post.authorId), content: post.content, createdAt: post.createdAt, updatedAt: post.updatedAt }; }
  async create(authorId: string, content: string): Promise<PostResponseDto> { const post = await this.posts.create(authorId, content); return this.dto(post.toObject() as PostRecord); }
  async list(authorId: string, page: number, limit: number) { const posts = await this.posts.listByAuthor(authorId, (page - 1) * limit, limit); return { items: posts.map(post => this.dto(post)), page, limit }; }
  async getVisible(postId: string, viewerId: string): Promise<PostRecord> {
    const post = await this.posts.findById(postId);
    if (!post || !await this.users.canViewProfile(viewerId, String(post.authorId))) throw new AppError(404, 'POST_NOT_FOUND', 'Post not found');
    return post;
  }
  async get(postId: string, viewerId: string): Promise<PostResponseDto> { return this.dto(await this.getVisible(postId, viewerId)); }
  async update(postId: string, viewerId: string, content: string): Promise<PostResponseDto> {
    const post = await this.getVisible(postId, viewerId);
    if (String(post.authorId) !== viewerId) throw new AppError(403, 'FORBIDDEN', 'Only the post author may edit it');
    const updated = await this.posts.updateByOwner(postId, viewerId, content);
    if (!updated) throw new AppError(404, 'POST_NOT_FOUND', 'Post not found');
    return this.dto(updated);
  }
  async delete(postId: string, viewerId: string): Promise<void> {
    const post = await this.getVisible(postId, viewerId);
    if (String(post.authorId) !== viewerId) throw new AppError(403, 'FORBIDDEN', 'Only the post author may delete it');
    if (!await this.posts.deleteByOwner(postId, viewerId)) throw new AppError(404, 'POST_NOT_FOUND', 'Post not found');
  }
}
