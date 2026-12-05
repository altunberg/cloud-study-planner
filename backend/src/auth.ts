
import type {
  APIGatewayProxyEventV2WithJWTAuthorizer,
} from 'aws-lambda'

export function getUserId(
  event: APIGatewayProxyEventV2WithJWTAuthorizer,
): string | null {
  const claims = event.requestContext.authorizer?.jwt?.claims

  if (!claims) {
    return null
  }

  const tenantId = claims.tid
  const objectId = claims.oid
  const scopes = String(claims.scp ?? '').split(' ')

  if (
    typeof tenantId !== 'string' ||
    typeof objectId !== 'string' ||
    !scopes.includes('access_as_user')
  ) {
    return null
  }

  return `${tenantId}:${objectId}`
}
